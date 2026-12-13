"use client";

import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { useCart } from "@/components/CartProvider";
import { Price } from "@/components/Price";
import { ProductArt } from "@/components/ProductArt";
import { QuantityControl } from "@/components/QuantityControl";
import { RequireSignIn } from "@/components/SignInForm";

export function CartView() {
  const { items, subtotal, setQuantity, removeItem } = useCart();

  const lines = items.flatMap((item) => {
    const product = getProduct(item.productId);
    return product ? [{ product, quantity: item.quantity }] : [];
  });

  return (
    <RequireSignIn intent="cart" when={lines.length > 0}>
      {lines.length === 0 ? (
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold">Your cart is empty</h1>
          <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-walmart px-6 font-bold text-white">
            Continue shopping
          </Link>
        </div>
      ) : (
        <CartContents lines={lines} subtotal={subtotal} setQuantity={setQuantity} removeItem={removeItem} />
      )}
    </RequireSignIn>
  );
}

function CartContents({
  lines,
  subtotal,
  setQuantity,
  removeItem,
}: {
  lines: { product: NonNullable<ReturnType<typeof getProduct>>; quantity: number }[];
  subtotal: number;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
}) {
  return (
    <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="text-2xl font-bold">Cart ({lines.reduce((sum, line) => sum + line.quantity, 0)})</h1>
        <ul className="mt-6 divide-y divide-line">
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="flex gap-4 py-5">
              <ProductArt product={product} className="h-24 w-24 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1">
                <Link href={`/product/${product.id}`} className="font-semibold hover:underline">
                  {product.name}
                </Link>
                <Price cents={product.price * quantity} className="mt-1 block text-lg" />
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <QuantityControl
                    value={quantity}
                    label={product.name}
                    onChange={(next) => setQuantity(product.id, next)}
                  />
                  <button type="button" className="text-sm font-semibold text-walmart" onClick={() => removeItem(product.id)}>
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <aside className="h-fit rounded-lg border border-line p-5">
        <p className="text-sm text-muted">Subtotal</p>
        <p className="text-2xl font-bold">{formatMoney(subtotal)}</p>
        <p className="mt-2 text-sm text-muted">Shipping and estimated tax are added at checkout.</p>
        <Link
          href="/checkout"
          className="mt-5 flex h-12 items-center justify-center rounded-full bg-walmart text-base font-bold text-white hover:bg-walmart-dark"
        >
          Continue to checkout
        </Link>
      </aside>
    </div>
  );
}
