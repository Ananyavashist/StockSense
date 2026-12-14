import { cookies } from "next/headers";
import { MissingDatabaseError } from "@/lib/db";
import { readCart, writeCart } from "@/lib/store";

const CART_COOKIE = "daily-basket-cart";

export async function GET() {
  try {
    const id = await cartId();
    const items = await readCart(id);
    return Response.json({ items });
  } catch (error) {
    return databaseError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const items = Array.isArray(body?.items) ? body.items : null;
    if (!items) return Response.json({ error: "Send the cart items to save." }, { status: 400 });
    const id = await cartId();
    const saved = await writeCart(id, items);
    return Response.json({ items: saved });
  } catch (error) {
    return databaseError(error);
  }
}

async function cartId() {
  const jar = await cookies();
  const current = jar.get(CART_COOKIE)?.value;
  if (current && /^[0-9a-f-]{36}$/i.test(current)) return current;
  const id = crypto.randomUUID();
  jar.set(CART_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return id;
}

function databaseError(error: unknown) {
  if (error instanceof MissingDatabaseError) {
    return Response.json({ error: "Database is not configured." }, { status: 503 });
  }
  return Response.json({ error: "The database could not be reached." }, { status: 502 });
}
