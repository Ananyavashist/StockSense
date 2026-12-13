"use client";

import Link from "next/link";
import { DEPARTMENTS } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { SparkMark } from "@/components/SparkMark";

export function Header() {
  const { count, subtotal } = useCart();
  const { username } = useAuth();
  const total = formatMoney(subtotal);

  return (
    <header className="sticky top-0 z-40">
      <div className="bg-walmart text-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-5 px-6 py-4">
          <Link href="/" aria-label="Walmart clone home" className="flex shrink-0 items-center gap-3 px-3 py-2">
            <SparkMark className="h-10 w-10" />
            <span className="pr-2 text-xl font-bold tracking-tight">Walmart clone</span>
          </Link>
          <p className="hidden rounded-full bg-navy px-[20px] py-[14px] text-xs leading-tight lg:block">
            <span className="block font-semibold">How do you want your items?</span>
            Sacramento, 95814 · Harbor Store
          </p>
          <form action="/search" className="order-last flex min-w-0 w-full flex-1 md:order-none md:w-auto" role="search">
            <label htmlFor="site-search" className="sr-only">
              Search
            </label>
            <input
              id="site-search"
              name="q"
              placeholder="Search everything"
              className="h-11 w-full rounded-l-full bg-white px-4 text-sm text-ink outline-none"
            />
            <button type="submit" aria-label="Search" className="h-11 rounded-r-full bg-white pr-1.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-walmart">
                <SearchIcon />
              </span>
            </button>
          </form>
          <div className="ml-auto flex items-center gap-4">
            <Link href="/account/orders" className="hidden text-center text-[14px] leading-tight hover:underline xl:block">
              Reorder
              <br />
              My Items
            </Link>
            <Link
              href={username ? "/account/orders" : "/account/sign-in"}
              className="text-center text-[14px] leading-tight hover:underline"
            >
              {username ? `Hi, ${username}` : "Sign In"}
              <br />
              Account
            </Link>
            <Link
              href="/cart"
              className="flex items-center gap-1.5"
              aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}, ${total}`}
            >
              <span className="relative">
                <CartIcon />
                {count > 0 ? (
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-spark px-1 text-[11px] font-bold text-navy">
                    {count}
                  </span>
                ) : null}
              </span>
              <span className="text-sm font-bold">{total}</span>
            </Link>
          </div>
        </div>
      </div>
      <nav aria-label="Departments" className="border-b border-line bg-white">
        <ul className="mx-auto flex max-w-[1280px] gap-1 overflow-x-auto px-4 py-2">
          {DEPARTMENTS.map((department) => (
            <li key={department}>
              <Link
                href={`/search?department=${department}`}
                className="block whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-[#f2f8fd]"
              >
                {department}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="white" strokeWidth="2" />
      <path d="M16 16.5 20 20.5" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
      <path
        d="M6 7h15l-1.6 8.2a2 2 0 0 1-2 1.6H9.2a2 2 0 0 1-2-1.6L5.2 4H3"
        fill="none"
        stroke="white"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="20" r="1.3" fill="white" />
      <circle cx="17" cy="20" r="1.3" fill="white" />
    </svg>
  );
}
