import { getProduct } from "./catalog";
import { createOrderIdentity, orderLookupKeys, pastOrders, todayOrderDate, type PastOrder } from "./orders";

const ORDERS_KEY = "walmart-clone-orders";
const EMPTY_ORDERS = "[]";
const MAX_QUANTITY = 10;

const listeners = new Set<() => void>();

export function subscribePlacedOrders(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function getPlacedOrdersSnapshot() {
  return localStorage.getItem(ORDERS_KEY) ?? EMPTY_ORDERS;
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

export function placeOrder(items: { productId: string; quantity: number }[]): PastOrder {
  const existing = parsePlacedOrders(getPlacedOrdersSnapshot());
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
  emit();
  return saved[0] ?? order;
}
