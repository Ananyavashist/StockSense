import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { ProductCard } from "@/components/ProductCard";
import { categoryImages } from "@/lib/categories";
import { searchProducts } from "@/lib/search";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; department?: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-5 py-10 text-sm text-muted">Loading results…</p>}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; department?: string }>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  const department = typeof params.department === "string" ? params.department : undefined;
  const results = searchProducts(query, department);
  const heading = query ? `Results for “${query}”` : department || "All items";
  const categoryImage = department ? categoryImages[department] : undefined;

  return (
    <div className="w-full px-5 py-6">
      {categoryImage ? (
        <div className="relative mb-6 flex h-40 items-end overflow-hidden rounded-lg p-5 text-white">
          <Image src={categoryImage} alt="" fill sizes="1280px" className="object-cover" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <h1 className="relative text-2xl font-bold">{heading}</h1>
        </div>
      ) : (
        <h1 className="text-xl font-bold">{heading}</h1>
      )}
      <p className="mt-1 text-sm text-muted">
        {results.length} {results.length === 1 ? "item" : "items"}
      </p>
      {results.length === 0 ? (
        <p className="mt-8">No matches. Try another search.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 xl:grid-cols-6">
          {results.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
