import { getProduct } from "./catalog";
import { orderTotalCents, shippingCents, taxCents } from "./checkout";

export type OrderStatus = "placed" | "delivered";

export type PastOrder = {
  id: string;
  number: string;
  placedOn: string;
  items: { productId: string; quantity: number }[];
  status?: OrderStatus;
};

export const pastOrders: PastOrder[] = [
  {
    id: "ord-48291",
    number: "20048291",
    placedOn: "2026-12-02",
    items: [
      { productId: "harbor-towels-2", quantity: 1 },
      { productId: "pantry-whole-milk", quantity: 1 },
      { productId: "pantry-large-eggs", quantity: 1 },
      { productId: "harbor-white-bread", quantity: 1 },
      { productId: "sunny-vine-tomatoes", quantity: 1 },
      { productId: "pantry-yellow-onions", quantity: 1 },
      { productId: "island-silken-tofu", quantity: 1 },
      { productId: "river-baguette", quantity: 1 },
      { productId: "harbor-green-onions", quantity: 1 },
      { productId: "baby-potato-bag", quantity: 1 },
    ],
  },
  {
    id: "ord-48110",
    number: "20048110",
    placedOn: "2026-11-21",
    items: [
      { productId: "clearday-towels-6", quantity: 1 },
      { productId: "sunny-cherry-tomatoes", quantity: 1 },
      { productId: "stone-sourdough", quantity: 1 },
      { productId: "sunny-oat-milk", quantity: 1 },
      { productId: "gold-organic-eggs", quantity: 1 },
      { productId: "sunny-sweet-onions", quantity: 1 },
    ],
  },
  {
    id: "ord-47902",
    number: "20047902",
    placedOn: "2026-11-08",
    items: [
      { productId: "daybreak-bedside-lamp", quantity: 1 },
      { productId: "softfold-towels", quantity: 1 },
      { productId: "harbor-cara-cara", quantity: 1 },
      { productId: "yukon-gold-potatoes", quantity: 1 },
      { productId: "millhouse-wheat-bread", quantity: 1 },
    ],
  },
  {
    id: "ord-47644",
    number: "20047644",
    placedOn: "2026-10-25",
    items: [
      { productId: "lumen-desk-lamp", quantity: 1 },
      { productId: "harbor-red-onions", quantity: 1 },
      { productId: "garden-beefsteak-tomatoes", quantity: 1 },
      { productId: "harbor-roma-tomatoes", quantity: 1 },
      { productId: "harbor-white-bread", quantity: 1 },
    ],
  },
  {
    id: "ord-47418",
    number: "20047418",
    placedOn: "2026-10-11",
    items: [
      { productId: "harbor-saucepan", quantity: 1 },
      { productId: "oakline-wooden-spoons", quantity: 1 },
      { productId: "harbor-tongs", quantity: 1 },
      { productId: "meadow-two-percent", quantity: 1 },
      { productId: "pasture-brown-eggs", quantity: 1 },
    ],
  },
  {
    id: "ord-47155",
    number: "20047155",
    placedOn: "2026-09-27",
    items: [
      { productId: "harbor-stock-pot", quantity: 1 },
      { productId: "cozy-bed-pillows", quantity: 1 },
      { productId: "sunny-mandarins", quantity: 1 },
    ],
  },
  {
    id: "ord-46901",
    number: "20046901",
    placedOn: "2026-09-14",
    items: [
      { productId: "bright-nonstick-skillet", quantity: 1 },
      { productId: "cozy-down-pillow", quantity: 1 },
      { productId: "harbor-whisk", quantity: 1 },
      { productId: "garden-blood-oranges", quantity: 1 },
    ],
  },
  {
    id: "ord-46620",
    number: "20046620",
    placedOn: "2026-08-30",
    items: [
      { productId: "lumen-table-lamp", quantity: 1 },
      { productId: "harbor-frying-pan", quantity: 1 },
      { productId: "hearth-throw-pillow", quantity: 1 },
    ],
  },
  {
    id: "ord-46388",
    number: "20046388",
    placedOn: "2026-08-12",
    items: [
      { productId: "harbor-saute-pan", quantity: 1 },
      { productId: "meadow-eggs-18", quantity: 1 },
      { productId: "russet-potato-bag", quantity: 1 },
      { productId: "cocoa-chocolate-milk", quantity: 1 },
      { productId: "sunny-navel-oranges", quantity: 1 },
    ],
  },
  {
    id: "ord-46012",
    number: "20046012",
    placedOn: "2026-07-28",
    items: [
      { productId: "oakline-cast-iron", quantity: 1 },
      { productId: "harbor-saute-pan", quantity: 1 },
      { productId: "harbor-whisk", quantity: 1 },
    ],
  },
];

export function orderBreakdown(order: PastOrder) {
  const lines = order.items.flatMap((item) => {
    const product = getProduct(item.productId);
    return product ? [{ product, quantity: item.quantity }] : [];
  });
  const subtotal = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  return {
    lines,
    subtotal,
    shipping: shippingCents(subtotal),
    tax: taxCents(subtotal),
    total: orderTotalCents(subtotal),
  };
}

export function orderLookupKeys(orders: PastOrder[]) {
  return new Set(orders.flatMap((order) => [order.id, order.number]));
}

export function createOrderIdentity(taken: Set<string>) {
  const base = Date.now() % 90000;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const suffix = String(10000 + ((base + attempt * 7919) % 90000));
    const id = `ord-${suffix}`;
    const number = `200${suffix}`;
    if (!taken.has(id) && !taken.has(number)) return { id, number };
  }
  const suffix = String(Date.now());
  return { id: `ord-${suffix}`, number: suffix };
}

export function todayOrderDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatOrderDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
