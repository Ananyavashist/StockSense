import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { searchProducts } from "@/lib/search";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; department?: string }>;
}) {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-sm text-muted">Loading results…</p>}>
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

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      <h1 className="text-xl font-bold">{heading}</h1>
      <p className="mt-1 text-sm text-muted">
        {results.length} {results.length === 1 ? "item" : "items"}
      </p>
      {results.length === 0 ? (
        <p className="mt-8">No matches. Try another search.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {results.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
