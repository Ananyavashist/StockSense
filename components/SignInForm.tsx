"use client";

import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const fieldClass =
  "h-11 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-walmart focus:ring-2 focus:ring-walmart/20";

function useClientReady() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function RequireSignIn({
  intent,
  when,
  children,
}: {
  intent: "cart" | "checkout";
  when: boolean;
  children: ReactNode;
}) {
  const ready = useClientReady();
  const { username } = useAuth();
  if (!ready) {
    return <p className="px-5 py-16 text-center text-sm text-muted">Loading…</p>;
  }
  if (when && !username) return <SignInForm intent={intent} />;
  return children;
}

export function SignInForm({ intent }: { intent?: "cart" | "checkout" }) {
  const { username, login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const heading = intent === "checkout" ? "Sign in to check out" : intent === "cart" ? "Sign in to see your cart" : "Sign in";
  const detail =
    intent === "checkout"
      ? "Your items stay in the cart. Checkout opens after you sign in."
      : intent === "cart"
        ? "Your items are still saved. Sign in to open the cart."
        : "Use your account to see past orders.";

  const frame = intent
    ? "mx-auto max-w-md px-5 py-12"
    : "m-auto w-full max-w-md px-5 py-12";

  if (username) {
    return (
      <div className={intent ? "mx-auto max-w-md px-5 py-16" : "m-auto w-full max-w-md px-5 py-12"}>
        <h1 className="text-2xl font-bold">You&apos;re signed in</h1>
        <p className="mt-2 text-sm text-muted">Hi, {username}. Your past orders are ready.</p>
        <Link
          href="/account/orders"
          className="mt-6 flex h-12 items-center justify-center rounded-full bg-walmart font-bold text-white hover:bg-walmart-dark"
        >
          View order history
        </Link>
      </div>
    );
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextUsername = String(data.get("username") ?? "");
    const password = String(data.get("password") ?? "");
    if (!login(nextUsername, password)) {
      setError("That username and password don't match.");
      return;
    }
    if (!intent) router.push("/account/orders");
  }

  return (
    <div className={frame}>
      <h1 className="text-2xl font-bold">{heading}</h1>
      <p className="mt-2 text-sm text-muted">{detail}</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold">
          Username
          <input name="username" autoComplete="username" required className={`mt-1 ${fieldClass}`} />
        </label>
        <label className="block text-sm font-semibold">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={`mt-1 ${fieldClass}`}
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          className="flex h-12 w-full items-center justify-center rounded-full bg-walmart font-bold text-white hover:bg-walmart-dark"
        >
          Sign in
        </button>
      </form>
    </div>
  );
}
