"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { getProduct } from "@/lib/catalog";
import { emptyDelivery } from "@/lib/checkout";
import type { CartItem, DeliveryDraft } from "@/lib/types";

const CART_KEY = "walmart-clone-cart";
const DELIVERY_KEY = "walmart-clone-delivery";
const MAX_QUANTITY = 10;
const EMPTY_CART = "[]";
const EMPTY_DELIVERY = JSON.stringify(emptyDelivery);

const listeners = new Set<() => void>();
let revision = 0;
let remote = true;
let queue: Promise<void> = Promise.resolve();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((listener) => listener());
}

function enqueue(task: () => Promise<void>) {
  queue = queue.then(task, task);
}

function getCartSnapshot() {
  return localStorage.getItem(CART_KEY) ?? EMPTY_CART;
}

function getDeliverySnapshot() {
  return localStorage.getItem(DELIVERY_KEY) ?? EMPTY_DELIVERY;
}

function writeCart(items: CartItem[], sync = true) {
  revision += 1;
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  emit();
  if (!sync || !remote) return;
  const saved = items;
  const current = revision;
  enqueue(async () => {
    if (!remote || current !== revision) return;
    try {
      const response = await fetch("/api/cart", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: saved }),
      });
      if (response.status === 503) remote = false;
    } catch {
      remote = false;
    }
  });
}

function loadCart() {
  const seen = revision;
  enqueue(async () => {
    try {
      const response = await fetch("/api/cart");
      if (response.status === 503) {
        remote = false;
        return;
      }
      if (!response.ok || seen !== revision) return;
      const body: unknown = await response.json();
      const remoteItems = parseCart(JSON.stringify(body && typeof body === "object" && "items" in body ? body.items : []));
      const localItems = parseCart(localStorage.getItem(CART_KEY) ?? EMPTY_CART);
      if (remoteItems.length === 0 && localItems.length > 0) {
        await fetch("/api/cart", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: localItems }),
        });
        return;
      }
      if (seen !== revision) return;
      localStorage.setItem(CART_KEY, JSON.stringify(remoteItems));
      emit();
    } catch {
      remote = false;
    }
  });
}

function writeDelivery(delivery: DeliveryDraft) {
  localStorage.setItem(DELIVERY_KEY, JSON.stringify(delivery));
  emit();
}

function parseCart(raw: string): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as { productId?: unknown; quantity?: unknown };
      if (typeof record.productId !== "string" || !getProduct(record.productId)) return [];
      const quantity = typeof record.quantity === "number" ? Math.floor(record.quantity) : 1;
      if (quantity < 1) return [];
      return [{ productId: record.productId, quantity: Math.min(MAX_QUANTITY, quantity) }];
    });
  } catch {
    return [];
  }
}

function parseDelivery(raw: string): DeliveryDraft {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return emptyDelivery;
    const record = parsed as Partial<DeliveryDraft>;
    return {
      name: typeof record.name === "string" ? record.name : "",
      email: typeof record.email === "string" ? record.email : "",
      phoneNumber: typeof record.phoneNumber === "string" ? record.phoneNumber : "",
      street: typeof record.street === "string" ? record.street : "",
      city: typeof record.city === "string" ? record.city : "",
      state: typeof record.state === "string" ? record.state : "",
      zipCode: typeof record.zipCode === "string" ? record.zipCode : "",
    };
  } catch {
    return emptyDelivery;
  }
}

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (productId: string, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  delivery: DeliveryDraft;
  updateDelivery: (patch: Partial<DeliveryDraft>) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within CartProvider");
  return value;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    loadCart();
  }, []);

  const cartRaw = useSyncExternalStore(subscribe, getCartSnapshot, () => EMPTY_CART);
  const deliveryRaw = useSyncExternalStore(subscribe, getDeliverySnapshot, () => EMPTY_DELIVERY);
  const items = useMemo(() => parseCart(cartRaw), [cartRaw]);
  const delivery = useMemo(() => parseDelivery(deliveryRaw), [deliveryRaw]);

  const addItem = useCallback((productId: string, quantity = 1) => {
    const current = parseCart(getCartSnapshot());
    const existing = current.find((item) => item.productId === productId);
    const next = existing
      ? current.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(MAX_QUANTITY, item.quantity + quantity) }
            : item,
        )
      : [...current, { productId, quantity: Math.min(MAX_QUANTITY, quantity) }];
    writeCart(next);
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    const next = parseCart(getCartSnapshot()).map((item) =>
      item.productId === productId
        ? { ...item, quantity: Math.min(MAX_QUANTITY, Math.max(1, quantity)) }
        : item,
    );
    writeCart(next);
  }, []);

  const removeItem = useCallback((productId: string) => {
    writeCart(parseCart(getCartSnapshot()).filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    writeCart([]);
  }, []);

  const updateDelivery = useCallback((patch: Partial<DeliveryDraft>) => {
    writeDelivery({ ...parseDelivery(getDeliverySnapshot()), ...patch });
  }, []);

  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => {
    const product = getProduct(item.productId);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);

  const value = useMemo(
    () => ({
      items,
      count,
      subtotal,
      addItem,
      setQuantity,
      removeItem,
      clearCart,
      delivery,
      updateDelivery,
    }),
    [items, count, subtotal, addItem, setQuantity, removeItem, clearCart, delivery, updateDelivery],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
