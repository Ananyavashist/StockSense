"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { getProduct } from "@/lib/catalog";
import { emptyDelivery } from "@/lib/checkout";
import type { CartItem, DeliveryDraft } from "@/lib/types";

const CART_KEY = "walmart-clone-cart";
const DELIVERY_KEY = "walmart-clone-delivery";
const MAX_QUANTITY = 10;
const EMPTY_CART = "[]";
const EMPTY_DELIVERY = JSON.stringify(emptyDelivery);

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((listener) => listener());
}

function getCartSnapshot() {
  return localStorage.getItem(CART_KEY) ?? EMPTY_CART;
}

function getDeliverySnapshot() {
  return localStorage.getItem(DELIVERY_KEY) ?? EMPTY_DELIVERY;
}

function writeCart(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  emit();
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
  lastAddedId: string | null;
  dismissAdded: () => void;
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
  const cartRaw = useSyncExternalStore(subscribe, getCartSnapshot, () => EMPTY_CART);
  const deliveryRaw = useSyncExternalStore(subscribe, getDeliverySnapshot, () => EMPTY_DELIVERY);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);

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
    setLastAddedId(productId);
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

  const dismissAdded = useCallback(() => setLastAddedId(null), []);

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
      lastAddedId,
      dismissAdded,
      delivery,
      updateDelivery,
    }),
    [items, count, subtotal, addItem, setQuantity, removeItem, clearCart, lastAddedId, dismissAdded, delivery, updateDelivery],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
