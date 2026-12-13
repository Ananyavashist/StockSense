"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { Price } from "@/components/Price";
import { ProductArt } from "@/components/ProductArt";
import { QuantityControl } from "@/components/QuantityControl";
import { Stars } from "@/components/Stars";
import type { Product } from "@/lib/types";

export function ProductDetail({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);

  return (
    <div className="mx-auto grid max-w-[1280px] items-start gap-8 px-4 py-8 md:grid-cols-2">
      <ProductArt product={product} className="mx-auto w-full max-w-sm rounded-lg md:max-w-md" />
      <div>
        <p className="text-sm text-muted">{product.brand}</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">{product.name}</h1>
        <div className="mt-2">
          <Stars rating={product.rating} count={product.reviewCount} />
        </div>
        <Price cents={product.price} className="mt-4 block text-4xl" />
        <p className="mt-3 text-sm font-medium text-walmart">Shipping, arrives tomorrow</p>
        <p className="mt-4 max-w-xl text-sm leading-6 text-ink">{product.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <QuantityControl value={quantity} onChange={setQuantity} label={product.name} />
          <button
            type="button"
            className="h-12 rounded-full bg-walmart px-8 text-base font-bold text-white hover:bg-walmart-dark"
            onClick={() => addItem(product.id, quantity)}
          >
            Add to cart
          </button>
        </div>
        <Link href="/cart" className="mt-4 inline-block text-sm font-semibold text-walmart">
          Go to cart
        </Link>
      </div>
    </div>
  );
}
