import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { featuredProducts } from "@/lib/catalog";

const promos = [
  {
    href: "/search?department=Grocery",
    eyebrow: "Grocery",
    title: "Stock the fridge",
    image: "/promos/grocery.jpg",
    flip: false,
  },
  {
    href: "/search?department=Household",
    eyebrow: "Household",
    title: "Paper, soap, and more",
    image: "/promos/household.png",
    flip: true,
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
              className="relative flex min-h-44 flex-col justify-end overflow-hidden rounded-lg p-5 text-white"
            >
              <Image
                src={promo.image}
                alt=""
                fill
                sizes="(max-width: 768px) 100vw, 640px"
                className="object-cover"
                style={promo.flip ? { transform: "scaleX(-1)" } : undefined}
              />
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
      <section className="mx-auto max-w-[1280px] px-4 py-8 pb-12">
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
