import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { featuredProducts } from "@/lib/catalog";
import { DEPARTMENTS } from "@/lib/types";

const promos = [
  {
    href: "/search?department=Grocery",
    eyebrow: "Grocery",
    title: "Stock the fridge",
    className: "bg-[#004f9a]",
  },
  {
    href: "/search?department=Household",
    eyebrow: "Household",
    title: "Paper, soap, and more",
    className: "bg-[#0f766e]",
  },
];

export default function Home() {
  const featured = featuredProducts();

  return (
    <div>
      <section className="bg-[#e6f1fc]">
        <div className="mx-auto grid max-w-[1280px] gap-4 px-4 py-6 md:grid-cols-2">
          {promos.map((promo) => (
            <Link
              key={promo.href}
              href={promo.href}
              className={`${promo.className} flex min-h-44 flex-col justify-end rounded-lg p-5 text-white`}
            >
              <p className="text-sm font-semibold">{promo.eyebrow}</p>
              <p className="mt-1 text-2xl font-bold">{promo.title}</p>
              <span className="mt-4 inline-flex h-9 w-fit items-center rounded-full bg-white px-4 text-sm font-bold text-ink">
                Shop now
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-[1280px] px-4 py-8">
        <h2 className="text-xl font-bold">Shop by department</h2>
        <ul className="mt-4 flex gap-4 overflow-x-auto">
          {DEPARTMENTS.map((department) => (
            <li key={department}>
              <Link
                href={`/search?department=${department}`}
                className="flex w-24 flex-col items-center gap-2 text-center text-sm font-semibold"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e6f1fc] text-lg font-bold text-walmart">
                  {department.slice(0, 1)}
                </span>
                {department}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto max-w-[1280px] px-4 pb-12">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Featured</h2>
          <Link href="/search" className="text-sm font-semibold text-walmart">
            View all
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
