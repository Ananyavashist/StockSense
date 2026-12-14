"use client";

import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { Price } from "@/components/Price";
import { ProductArt } from "@/components/ProductArt";
import { Stars } from "@/components/Stars";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();

  return (
    <article className="flex h-fit flex-col">
      <Link href={`/product/${product.id}`} className="group">
        <ProductArt product={product} className="rounded-md" />
        <Price cents={product.price} className="mt-3 block text-lg" />
        <h3 className="mt-1 text-sm text-ink group-hover:underline">{product.name}</h3>
      </Link>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-sm text-muted">{product.department}</p>
        <Stars rating={product.rating} count={product.reviewCount} />
      </div>
      <button
        type="button"
        className="mt-3 inline-flex w-fit items-center rounded-full bg-walmart px-4 py-1.5 text-sm font-bold text-white hover:bg-walmart-dark"
        onClick={() => addItem(product.id)}
      >
        <span aria-hidden="true">+ Add</span>
        <span className="sr-only">Add {product.name} to cart</span>
      </button>
    </article>
  );
}
