"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DEPARTMENTS } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { SparkMark } from "@/components/SparkMark";

export function Header() {
  const { count, subtotal } = useCart();
  const { username } = useAuth();
  const pathname = usePathname();
  const total = formatMoney(subtotal);
  const showDepartments =
    pathname !== "/checkout" && pathname !== "/account/orders" && pathname !== "/account/sign-in";

  return (
    <header className="sticky top-0 z-40">
      <div className="relative z-10 bg-walmart text-white">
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
            {username ? (
              <AccountMenu username={username} />
            ) : (
              <Link href="/account/sign-in" className="text-center text-[14px] leading-tight hover:underline">
                Sign In
                <br />
                Account
              </Link>
            )}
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
      {showDepartments ? (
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
      ) : null}
    </header>
  );
}

function AccountMenu({ username }: { username: string }) {
  const { logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className="text-center text-[14px] leading-tight hover:underline"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        Hi, {username}
        <br />
        Account
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-lg bg-white py-1 text-left text-sm text-ink shadow-lg">
          <Link
            href="/account/orders"
            role="menuitem"
            className="block px-4 py-2 hover:bg-[#f2f8fd]"
            onClick={() => setOpen(false)}
          >
            Purchase history
          </Link>
          <button
            type="button"
            role="menuitem"
            className="block w-full px-4 py-2 text-left font-semibold hover:bg-[#f2f8fd]"
            onClick={() => {
              setOpen(false);
              logout();
              router.push("/");
            }}
          >
            Log out
          </button>
        </div>
      ) : null}
    </div>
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
