"use client";

import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { useCart } from "@/components/CartProvider";
import { Price } from "@/components/Price";
import { ProductArt } from "@/components/ProductArt";

export function AddedDrawer() {
  const { lastAddedId, dismissAdded, items, subtotal } = useCart();
  const product = lastAddedId ? getProduct(lastAddedId) : undefined;
  const quantity = items.find((item) => item.productId === lastAddedId)?.quantity;

  if (!product || quantity == null) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close added to cart" onClick={dismissAdded} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="added-title"
        className="relative flex h-full w-full max-w-md flex-col bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="added-title" className="text-xl font-bold">
            Added to cart
          </h2>
          <button type="button" className="text-2xl leading-none" aria-label="Close" onClick={dismissAdded}>
            ×
          </button>
        </div>
        <div className="mt-6 flex gap-4">
          <ProductArt product={product} className="h-24 w-24 shrink-0 rounded-md" />
          <div>
            <p className="font-semibold">{product.name}</p>
            <p className="mt-1 text-sm text-muted">Qty {quantity}</p>
            <Price cents={product.price} className="mt-2 text-lg" />
          </div>
        </div>
        <p className="mt-6 text-sm">
          Cart subtotal <span className="font-bold">{formatMoney(subtotal)}</span>
        </p>
        <div className="mt-auto flex flex-col gap-3">
          <Link
            href="/cart"
            onClick={dismissAdded}
            className="flex h-12 items-center justify-center rounded-full bg-walmart text-base font-bold text-white hover:bg-walmart-dark"
          >
            View cart
          </Link>
          <button type="button" className="h-12 rounded-full text-sm font-semibold text-walmart" onClick={dismissAdded}>
            Continue shopping
          </button>
        </div>
      </aside>
    </div>
  );
}
