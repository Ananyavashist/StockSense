import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { categoryImages } from "@/lib/categories";
import { departmentSummaries, featuredProducts, popularProducts, products } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";

const promos = [
  {
    href: "/search?department=Grocery",
    eyebrow: "Grocery",
    title: "Stock the fridge",
    image: "/promos/grocery-v2.jpg",
    flip: false,
  },
  {
    href: "/search?department=Household",
    eyebrow: "Household",
    title: "Paper, soap, and more",
    image: "/promos/household-v2.jpg",
    flip: false,
  },
];

const facts = [
  { label: `${products.length} items`, detail: "In 7 departments" },
  { label: "Free shipping", detail: `On orders of ${formatMoney(3500)}` },
  { label: "Arrives tomorrow", detail: "On in-stock items" },
  { label: "Tax 8.25%", detail: "Added at checkout" },
];

export default function Home() {
  const featured = featuredProducts();
  const popular = popularProducts();
  const departments = departmentSummaries();

  return (
    <div>
      <section className="bg-[#eef2ff]">
        <div className="grid w-full gap-4 px-5 py-4 md:grid-cols-2">
          {promos.map((promo) => (
            <Link
              key={promo.href}
              href={promo.href}
              className="relative flex min-h-44 flex-col justify-end overflow-hidden rounded-lg p-5 text-white"
            >
              <Image src={promo.image} alt="" fill sizes="50vw" className="object-cover" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
              <span className="relative">
                <p className="text-sm font-semibold">{promo.eyebrow}</p>
                <p className="mt-1 text-2xl font-bold">{promo.title}</p>
                <span className="mt-4 inline-flex h-9 w-fit items-center rounded-full bg-white px-4 text-sm font-bold text-ink">
                  Shop now
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="grid w-full grid-cols-2 border-b border-line md:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="px-5 py-4">
            <p className="text-sm font-bold">{fact.label}</p>
            <p className="mt-1 text-sm text-muted">{fact.detail}</p>
          </div>
        ))}
      </section>
      <section className="w-full px-5 pt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Shop by category</h2>
          <p className="text-sm text-muted">{products.length} items</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-4">
          {departments.map((department) => (
            <Link
              key={department.name}
              href={`/search?department=${department.name}`}
              className="group w-36 rounded-lg bg-[#eef2ff] p-2"
            >
              <span className="relative block aspect-square overflow-hidden rounded-md bg-white">
                <Image src={categoryImages[department.name]} alt="" fill sizes="180px" className="object-cover" />
              </span>
              <span className="mt-2 block text-sm font-semibold group-hover:underline">{department.name}</span>
            </Link>
          ))}
        </div>
      </section>
      <section className="w-full px-5 py-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Popular right now</h2>
          <Link href="/search" className="text-sm font-semibold text-walmart">
            View all
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 xl:grid-cols-6">
          {popular.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
      <section className="w-full px-5 pb-12">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">Frequently ordered</h2>
          <p className="text-sm text-muted">{featured.length} groceries and household staples</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 xl:grid-cols-6">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
