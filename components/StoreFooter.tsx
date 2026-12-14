import Link from "next/link";
import { departmentSummaries, products } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";

export function StoreFooter() {
  const departments = departmentSummaries();

  return (
    <footer className="mt-auto border-t border-line bg-[#f8f8f8]">
      <div className="grid w-full gap-8 px-5 py-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-sm font-bold">Harbor Store</p>
          <p className="mt-2 text-sm leading-6 text-muted">Sacramento, 95814. {products.length} items ready for pickup or delivery.</p>
        </div>
        <div>
          <p className="text-sm font-bold">Departments</p>
          <ul className="mt-2 space-y-1">
            {departments.map((department) => (
              <li key={department.name}>
                <Link href={`/search?department=${department.name}`} className="text-sm text-ink hover:underline">
                  {department.name}
                  <span className="text-muted"> · {department.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-bold">Orders</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li>
              <Link href="/cart" className="hover:underline">
                Cart
              </Link>
            </li>
            <li>
              <Link href="/account/orders" className="hover:underline">
                Purchase history
              </Link>
            </li>
            <li>
              <Link href="/account/sign-in" className="hover:underline">
                Sign in
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-bold">At checkout</p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Shipping is free at {formatMoney(3500)}. Tax is 8.25%. Payment runs through ParaBank.
          </p>
        </div>
      </div>
    </footer>
  );
}
