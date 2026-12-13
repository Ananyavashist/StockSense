"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { Price } from "@/components/Price";
import { ProductArt } from "@/components/ProductArt";
import { formatMoney } from "@/lib/money";
import { formatOrderDate, orderBreakdown, pastOrders } from "@/lib/orders";
import { getPlacedOrdersSnapshot, parsePlacedOrders, subscribePlacedOrders } from "@/lib/placed-orders";

export function OrderHistory() {
  const { username, logout } = useAuth();
  const { addItem } = useCart();
  const router = useRouter();
  const placedRaw = useSyncExternalStore(subscribePlacedOrders, getPlacedOrdersSnapshot, () => "[]");
  const orders = useMemo(() => [...parsePlacedOrders(placedRaw), ...pastOrders], [placedRaw]);

  if (!username) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Sign in to see your orders</h1>
        <p className="mt-2 text-sm text-muted">Order history is saved to your account.</p>
        <Link
          href="/account/sign-in"
          className="mt-6 inline-flex h-12 items-center rounded-full bg-walmart px-6 font-bold text-white hover:bg-walmart-dark"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Purchase history</h1>
          <p className="mt-1 text-sm text-muted">Hi, {username}. {orders.length} orders.</p>
        </div>
        <button
          type="button"
          className="text-sm font-semibold text-walmart"
          onClick={() => {
            logout();
            router.push("/");
          }}
        >
          Sign out
        </button>
      </div>
      <ul className="mt-6 space-y-6">
        {orders.map((order) => {
          const { lines, subtotal, shipping, tax, total } = orderBreakdown(order);
          return (
            <li key={order.id} className="rounded-lg border border-line p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold">{formatOrderDate(order.placedOn)}</p>
                  <p className="text-sm text-muted">Order #{order.number}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-walmart">{order.status === "placed" ? "Placed" : "Delivered"}</p>
                  <p className="text-lg font-bold">{formatMoney(total)}</p>
                </div>
              </div>
              <ul className="mt-4 divide-y divide-line">
                {lines.map(({ product, quantity }) => (
                  <li key={product.id} className="flex items-center gap-3 py-3">
                    <ProductArt product={product} className="h-16 w-16 shrink-0 rounded-md" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${product.id}`} className="text-sm font-semibold hover:underline">
                        {product.name}
                      </Link>
                      <p className="text-xs text-muted">Qty {quantity}</p>
                    </div>
                    <Price cents={product.price * quantity} />
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1 text-sm">
                <Row label="Subtotal" value={formatMoney(subtotal)} />
                <Row label="Shipping" value={shipping === 0 ? "Free" : formatMoney(shipping)} />
                <Row label="Tax" value={formatMoney(tax)} />
                <Row label="Total" value={formatMoney(total)} bold />
              </dl>
              <button
                type="button"
                className="mt-4 inline-flex h-10 items-center rounded-full border border-walmart px-4 text-sm font-bold text-walmart hover:bg-[#f2f8fd]"
                onClick={() => {
                  for (const line of lines) addItem(line.product.id, line.quantity);
                  router.push("/cart");
                }}
              >
                Reorder
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Row({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${bold ? "font-bold" : "text-muted"}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
