"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

const fieldClass =
  "h-11 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-walmart focus:ring-2 focus:ring-walmart/20";

export function SignInForm() {
  const { username, login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");

  if (username) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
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
    router.push("/account/orders");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-2xl font-bold">Sign in</h1>
      <p className="mt-2 text-sm text-muted">Use your account to see past orders.</p>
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
