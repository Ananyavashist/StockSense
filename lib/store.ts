import { products } from "./catalog";
import { MissingDatabaseError, sql } from "./db";
import { createOrderIdentity, pastOrders, type PastOrder } from "./orders";
import { DEMO_USERNAME } from "./auth";

const MAX_QUANTITY = 10;

let pending: Promise<void> | null = null;

export function readyStore() {
  pending ??= setup().catch((error) => {
    pending = null;
    throw error;
  });
  return pending;
}

export async function readCart(cartId: string) {
  await readyStore();
  const db = sql();
  await db`INSERT INTO carts (id) VALUES (${cartId}::uuid) ON CONFLICT (id) DO NOTHING`;
  const rows = await db`
    SELECT product_id, quantity
    FROM cart_items
    WHERE cart_id = ${cartId}::uuid
    ORDER BY product_id
  `;
  return rows.flatMap((row) => readLine(row.product_id, row.quantity));
}

export async function writeCart(cartId: string, items: { productId: string; quantity: number }[]) {
  await readyStore();
  const db = sql();
  const lines = items.flatMap((item) => readLine(item.productId, item.quantity));
  const known = new Set(products.map((product) => product.id));
  const saved = lines.filter((line) => known.has(line.productId));
  await db`INSERT INTO carts (id) VALUES (${cartId}::uuid) ON CONFLICT (id) DO NOTHING`;
  await db`DELETE FROM cart_items WHERE cart_id = ${cartId}::uuid`;
  if (saved.length === 0) return [];
  await db.transaction(
    saved.map(
      (line) =>
        db`INSERT INTO cart_items (cart_id, product_id, quantity)
          VALUES (${cartId}::uuid, ${line.productId}, ${line.quantity})`,
    ),
  );
  return saved;
}

export async function listOrders(username: string): Promise<PastOrder[]> {
  await readyStore();
  const name = username.trim();
  if (!name) return [];
  const db = sql();
  const rows = await db`
    SELECT o.id, o.number, o.placed_on, o.status, oi.product_id, oi.quantity
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    WHERE o.username = ${name}
    ORDER BY o.placed_on DESC, o.number DESC, oi.product_id
  `;
  const orders = new Map<string, PastOrder>();
  for (const row of rows) {
    const id = String(row.id);
    const line = readLine(row.product_id, row.quantity);
    if (line.length === 0) continue;
    const existing = orders.get(id);
    if (existing) {
      existing.items.push(line[0]);
      continue;
    }
    orders.set(id, {
      id,
      number: String(row.number),
      placedOn: day(row.placed_on),
      status: row.status === "placed" ? "placed" : "delivered",
      items: [line[0]],
    });
  }
  return [...orders.values()];
}

export async function createOrder(username: string, items: { productId: string; quantity: number }[]) {
  await readyStore();
  const name = username.trim();
  if (!name) throw new Error("Sign in before saving an order.");
  const known = new Set(products.map((product) => product.id));
  const lines = items.flatMap((item) => readLine(item.productId, item.quantity)).filter((line) => known.has(line.productId));
  if (lines.length === 0) throw new Error("This order has no items to save.");

  const db = sql();
  const existing = await db`SELECT id, number FROM orders`;
  const taken = new Set(existing.flatMap((row) => [String(row.id), String(row.number)]));
  const identity = createOrderIdentity(taken);
  const placedOn = new Date().toISOString().slice(0, 10);
  await db.transaction([
    db`INSERT INTO orders (id, number, username, placed_on, status)
      VALUES (${identity.id}, ${identity.number}, ${name}, ${placedOn}, 'placed')`,
    ...lines.map(
      (line) =>
        db`INSERT INTO order_items (order_id, product_id, quantity)
          VALUES (${identity.id}, ${line.productId}, ${line.quantity})`,
    ),
  ]);
  const order: PastOrder = {
    id: identity.id,
    number: identity.number,
    placedOn,
    status: "placed",
    items: lines,
  };
  return order;
}

async function setup() {
  const db = sql();
  await db.transaction([
    db`CREATE TABLE IF NOT EXISTS products (
      id text PRIMARY KEY,
      name text NOT NULL,
      brand text NOT NULL,
      department text NOT NULL,
      price integer NOT NULL,
      rating real NOT NULL,
      review_count integer NOT NULL,
      description text NOT NULL
    )`,
    db`CREATE TABLE IF NOT EXISTS carts (
      id uuid PRIMARY KEY,
      updated_at timestamptz NOT NULL DEFAULT now()
    )`,
    db`CREATE TABLE IF NOT EXISTS cart_items (
      cart_id uuid NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      product_id text NOT NULL REFERENCES products(id),
      quantity integer NOT NULL CHECK (quantity >= 1 AND quantity <= 10),
      PRIMARY KEY (cart_id, product_id)
    )`,
    db`CREATE TABLE IF NOT EXISTS orders (
      id text PRIMARY KEY,
      number text NOT NULL UNIQUE,
      username text NOT NULL,
      placed_on date NOT NULL,
      status text NOT NULL
    )`,
    db`CREATE TABLE IF NOT EXISTS order_items (
      order_id text NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id text NOT NULL REFERENCES products(id),
      quantity integer NOT NULL CHECK (quantity >= 1),
      PRIMARY KEY (order_id, product_id)
    )`,
  ]);

  await db.transaction(
    products.map(
      (product) =>
        db`INSERT INTO products (id, name, brand, department, price, rating, review_count, description)
          VALUES (
            ${product.id},
            ${product.name},
            ${product.brand},
            ${product.department},
            ${product.price},
            ${product.rating},
            ${product.reviewCount},
            ${product.description}
          )
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            brand = EXCLUDED.brand,
            department = EXCLUDED.department,
            price = EXCLUDED.price,
            rating = EXCLUDED.rating,
            review_count = EXCLUDED.review_count,
            description = EXCLUDED.description`,
    ),
  );

  for (const order of pastOrders) {
    const inserted = await db`
      INSERT INTO orders (id, number, username, placed_on, status)
      VALUES (${order.id}, ${order.number}, ${DEMO_USERNAME}, ${order.placedOn}, 'delivered')
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    `;
    if (inserted.length === 0) continue;
    await db.transaction(
      order.items.map(
        (item) =>
          db`INSERT INTO order_items (order_id, product_id, quantity)
            VALUES (${order.id}, ${item.productId}, ${item.quantity})
            ON CONFLICT (order_id, product_id) DO NOTHING`,
      ),
    );
  }
}

function readLine(productId: unknown, quantity: unknown) {
  if (typeof productId !== "string" || !productId) return [];
  const count = typeof quantity === "number" ? quantity : Number(quantity);
  if (!Number.isInteger(count) || count < 1) return [];
  return [{ productId, quantity: Math.min(MAX_QUANTITY, count) }];
}

function day(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "string") return value.slice(0, 10);
  return "";
}

export { MissingDatabaseError };
