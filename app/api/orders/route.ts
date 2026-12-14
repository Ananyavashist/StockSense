import { MissingDatabaseError } from "@/lib/db";
import { createOrder, listOrders } from "@/lib/store";

export async function GET(request: Request) {
  try {
    const username = new URL(request.url).searchParams.get("username") ?? "";
    const orders = await listOrders(username);
    return Response.json({ orders });
  } catch (error) {
    return databaseError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = typeof body?.username === "string" ? body.username : "";
    const items = Array.isArray(body?.items) ? body.items : null;
    if (!username.trim() || !items) {
      return Response.json({ error: "Sign in and send the order items to save." }, { status: 400 });
    }
    const order = await createOrder(username, items);
    return Response.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Sign in")) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message.startsWith("This order")) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    return databaseError(error);
  }
}

function databaseError(error: unknown) {
  if (error instanceof MissingDatabaseError) {
    return Response.json({ error: "Database is not configured." }, { status: 503 });
  }
  return Response.json({ error: "The database could not be reached." }, { status: 502 });
}
