import { getProduct } from "./catalog";
import { createOrderIdentity, orderLookupKeys, pastOrders, todayOrderDate, type PastOrder } from "./orders";

const ORDERS_KEY = "walmart-clone-orders";
const EMPTY_ORDERS = "[]";
const MAX_QUANTITY = 10;

const listeners = new Set<() => void>();
let snapshot = EMPTY_ORDERS;
let fromDatabase = false;

export function subscribePlacedOrders(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function getPlacedOrdersSnapshot() {
  return snapshot;
}

export function ordersFromDatabase() {
  return fromDatabase;
}

export async function loadOrders(username: string) {
  try {
    const response = await fetch(`/api/orders?username=${encodeURIComponent(username)}`);
    if (!response.ok) return false;
    const body: unknown = await response.json();
    const orders = body && typeof body === "object" && "orders" in body ? body.orders : [];
    snapshot = JSON.stringify(orders);
    fromDatabase = true;
    emit();
    return true;
  } catch {
    return false;
  }
}

export function parsePlacedOrders(raw: string): PastOrder[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as {
        id?: unknown;
        number?: unknown;
        placedOn?: unknown;
        status?: unknown;
        items?: unknown;
      };
      if (typeof record.id !== "string" || typeof record.number !== "string") return [];
      if (typeof record.placedOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(record.placedOn)) return [];
      if (!Array.isArray(record.items)) return [];
      const items = record.items.flatMap((line) => {
        if (!line || typeof line !== "object") return [];
        const entry = line as { productId?: unknown; quantity?: unknown };
        if (typeof entry.productId !== "string" || !getProduct(entry.productId)) return [];
        const quantity = typeof entry.quantity === "number" ? Math.floor(entry.quantity) : 1;
        if (quantity < 1) return [];
        return [{ productId: entry.productId, quantity: Math.min(MAX_QUANTITY, quantity) }];
      });
      if (items.length === 0) return [];
      const status = record.status === "placed" || record.status === "delivered" ? record.status : undefined;
      return [{ id: record.id, number: record.number, placedOn: record.placedOn, items, status }];
    });
  } catch {
    return [];
  }
}

export async function placeOrder(username: string, items: { productId: string; quantity: number }[]): Promise<PastOrder> {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, items }),
  });
  if (response.ok) {
    const body: unknown = await response.json();
    const order = body && typeof body === "object" && "order" in body ? body.order : null;
    const saved = parsePlacedOrders(JSON.stringify(order ? [order] : []));
    if (saved[0]) {
      const current = parsePlacedOrders(snapshot).filter((item) => item.id !== saved[0].id);
      snapshot = JSON.stringify([saved[0], ...current]);
      fromDatabase = true;
      emit();
      return saved[0];
    }
  }
  if (response.status !== 503) {
    throw new Error("Could not save the order.");
  }
  return placeOrderLocally(items);
}

function placeOrderLocally(items: { productId: string; quantity: number }[]) {
  const existing = parsePlacedOrders(localStorage.getItem(ORDERS_KEY) ?? EMPTY_ORDERS);
  const identity = createOrderIdentity(orderLookupKeys([...pastOrders, ...existing]));
  const order: PastOrder = {
    id: identity.id,
    number: identity.number,
    placedOn: todayOrderDate(),
    status: "placed",
    items,
  };
  const saved = parsePlacedOrders(JSON.stringify([order, ...existing]));
  localStorage.setItem(ORDERS_KEY, JSON.stringify(saved.length > 0 ? saved : [order]));
  snapshot = JSON.stringify(saved);
  emit();
  return saved[0] ?? order;
}
