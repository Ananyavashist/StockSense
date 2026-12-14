"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import { deliveryIsComplete, orderTotalCents, shippingCents, taxCents } from "@/lib/checkout";
import { formatMoney } from "@/lib/money";
import type { BankLogin, BillPayReceipt } from "@/lib/parabank";
import { BANK_PASSWORD, BANK_USERNAME, STORE_PAYEE_NAME } from "@/lib/parabank";
import { placeOrder } from "@/lib/placed-orders";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { ProductArt } from "@/components/ProductArt";
import { RequireSignIn } from "@/components/SignInForm";

const fieldClass =
  "h-11 w-full rounded-md border border-line px-3 text-sm outline-none focus:border-walmart focus:ring-2 focus:ring-walmart/20";

type Step = "delivery" | "review" | "payment";

export function CheckoutFlow() {
  const { items } = useCart();
  const [receipt, setReceipt] = useState<(BillPayReceipt & { orderNumber: string }) | null>(null);

  return (
    <RequireSignIn intent="checkout" when={items.length > 0 && !receipt}>
      <CheckoutBody receipt={receipt} setReceipt={setReceipt} />
    </RequireSignIn>
  );
}

function CheckoutBody({
  receipt,
  setReceipt,
}: {
  receipt: (BillPayReceipt & { orderNumber: string }) | null;
  setReceipt: (receipt: BillPayReceipt & { orderNumber: string }) => void;
}) {
  const { username } = useAuth();
  const { items, subtotal, delivery, updateDelivery, clearCart } = useCart();
  const [step, setStep] = useState<Step>("delivery");
  const [error, setError] = useState("");

  if (receipt) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <h1 className="text-2xl font-bold">Payment sent</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          ParaBank paid {STORE_PAYEE_NAME} from account #{receipt.accountId}. This order is not charged again.
        </p>
        <p className="mt-6 text-sm text-muted">Amount paid</p>
        <p className="text-3xl font-bold">{formatMoney(Math.round(receipt.amount * 100))}</p>
        <dl className="mt-6 space-y-2 rounded-lg border border-line p-4 text-sm">
          <Row label="Order ID" value={`#${receipt.orderNumber}`} />
          <Row label="Payee" value={receipt.payeeName} />
          <Row label="Account" value={`#${receipt.accountId}`} />
        </dl>
        <Link
          href="/"
          className="mt-6 flex h-12 items-center justify-center rounded-full bg-walmart font-bold text-white hover:bg-walmart-dark"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-full bg-walmart px-6 font-bold text-white">
          Continue shopping
        </Link>
      </div>
    );
  }

  const lines = items.flatMap((item) => {
    const product = getProduct(item.productId);
    return product ? [{ product, quantity: item.quantity }] : [];
  });
  const shipping = shippingCents(subtotal);
  const tax = taxCents(subtotal);
  const total = orderTotalCents(subtotal);

  function continueToReview(event: FormEvent) {
    event.preventDefault();
    if (!deliveryIsComplete(delivery)) {
      setError("Enter the delivery details to continue.");
      return;
    }
    setError("");
    setStep("review");
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <ol className="mt-4 flex gap-4 text-sm font-semibold">
        <StepLabel active={step === "delivery"} done={step !== "delivery"} label="1. Delivery" />
        <StepLabel active={step === "review"} done={step === "payment"} label="2. Review" />
        <StepLabel active={step === "payment"} done={false} label="3. Payment" />
      </ol>

      {step === "delivery" ? (
        <form className="mt-8 grid gap-4" onSubmit={continueToReview}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" value={delivery.name} autoComplete="name" onChange={(name) => updateDelivery({ name })} />
            <Field label="Email" type="email" value={delivery.email} autoComplete="email" onChange={(email) => updateDelivery({ email })} />
            <Field label="Phone" type="tel" value={delivery.phoneNumber} autoComplete="tel" onChange={(phoneNumber) => updateDelivery({ phoneNumber })} />
            <Field label="Street" value={delivery.street} autoComplete="street-address" onChange={(street) => updateDelivery({ street })} />
            <Field label="City" value={delivery.city} autoComplete="address-level2" onChange={(city) => updateDelivery({ city })} />
            <Field label="State" value={delivery.state} autoComplete="address-level1" onChange={(state) => updateDelivery({ state })} />
            <Field label="ZIP code" value={delivery.zipCode} autoComplete="postal-code" onChange={(zipCode) => updateDelivery({ zipCode })} />
          </div>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <button type="submit" className="h-12 rounded-full bg-walmart text-base font-bold text-white hover:bg-walmart-dark">
            Continue to review
          </button>
        </form>
      ) : null}

      {step === "review" ? (
        <section className="mt-8">
          <h2 className="text-lg font-bold">Delivery</h2>
          <p className="mt-2 text-sm leading-6">
            {delivery.name}
            <br />
            {delivery.street}
            <br />
            {delivery.city}, {delivery.state} {delivery.zipCode}
            <br />
            {delivery.phoneNumber}
          </p>
          <button type="button" className="mt-2 text-sm font-semibold text-walmart" onClick={() => setStep("delivery")}>
            Edit delivery
          </button>
          <h2 className="mt-8 text-lg font-bold">Items</h2>
          <ul className="mt-3 divide-y divide-line">
            {lines.map(({ product, quantity }) => (
              <li key={product.id} className="flex items-center gap-3 py-3">
                <ProductArt product={product} className="h-16 w-16 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{product.name}</p>
                  <p className="text-sm text-muted">Qty {quantity}</p>
                </div>
                <p className="text-sm font-semibold">{formatMoney(product.price * quantity)}</p>
              </li>
            ))}
          </ul>
          <Totals subtotal={subtotal} shipping={shipping} tax={tax} total={total} />
          <button
            type="button"
            className="mt-6 h-12 w-full rounded-full bg-walmart text-base font-bold text-white hover:bg-walmart-dark"
            onClick={() => setStep("payment")}
          >
            Continue to payment
          </button>
        </section>
      ) : null}

      {step === "payment" ? (
        <PaymentStep
          total={total}
          onBack={() => setStep("review")}
          onPaid={async (next) => {
            if (!username) return;
            try {
              const placed = await placeOrder(
                username,
                lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
              );
              setReceipt({ ...next, orderNumber: placed.number });
              clearCart();
            } catch {
              setError("ParaBank accepted the payment, but the order was not saved.");
            }
          }}
        />
      ) : null}
    </div>
  );
}

function PaymentStep({
  total,
  onBack,
  onPaid,
}: {
  total: number;
  onBack: () => void;
  onPaid: (receipt: BillPayReceipt) => void;
}) {
  const [username, setUsername] = useState(BANK_USERNAME);
  const [password, setPassword] = useState(BANK_PASSWORD);
  const [session, setSession] = useState<BankLogin | null>(null);
  const [accountId, setAccountId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const selected = session?.accounts.find((account) => account.id === accountId) ?? null;
  const canPay = Boolean(selected && Math.round(selected.balance * 100) >= total);

  async function connect(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/parabank/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        setSession(null);
        setAccountId(null);
        setError(readError(payload));
        return;
      }
      const next = readLogin(payload);
      if (!next) {
        setError("ParaBank did not return any accounts.");
        return;
      }
      setSession(next);
      const payable = next.accounts.find((account) => Math.round(account.balance * 100) >= total);
      setAccountId(payable?.id ?? null);
    } catch {
      setError("ParaBank is not reachable right now.");
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    if (!canPay || accountId === null) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/parabank/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, accountId, amountCents: total }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        setError(readError(payload));
        return;
      }
      const receipt = readReceipt(payload);
      if (!receipt) {
        setError("ParaBank did not confirm the payment.");
        return;
      }
      setPassword("");
      onPaid(receipt);
    } catch {
      setError("ParaBank is not reachable right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold">Pay with ParaBank</h2>
      <p className="mt-2 text-sm leading-6 text-muted">
        Sign in to ParaBank here. The payment stays on this page and is sent to {STORE_PAYEE_NAME}.
      </p>
      <p className="mt-6 text-sm text-muted">Order total</p>
      <p className="text-3xl font-bold">{formatMoney(total)}</p>

      {session ? (
        <fieldset className="mt-6">
          <legend className="text-sm font-semibold">
            {session.firstName ? `${session.firstName}'s accounts` : "Accounts"}
          </legend>
          <div className="mt-3 space-y-2">
            {session.accounts.map((account) => {
              const enough = Math.round(account.balance * 100) >= total;
              return (
                <label
                  key={account.id}
                  className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm ${
                    enough ? "border-line" : "border-line text-muted"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="parabank-account"
                      checked={accountId === account.id}
                      disabled={!enough || busy}
                      onChange={() => setAccountId(account.id)}
                    />
                    <span>
                      <span className="block font-semibold capitalize">{account.type.toLowerCase()}</span>
                      <span className="text-muted">#{account.id}</span>
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold">{formatMoney(Math.round(account.balance * 100))}</span>
                    {enough ? null : <span className="text-sm">Below this order</span>}
                  </span>
                </label>
              );
            })}
          </div>
          {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
          <button
            type="button"
            disabled={!canPay || busy}
            className="mt-6 h-12 w-full rounded-full bg-walmart text-base font-bold text-white hover:bg-walmart-dark disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
            onClick={() => void pay()}
          >
            {busy ? "Sending payment…" : "Pay with ParaBank"}
          </button>
          <button
            type="button"
            className="mt-3 text-sm font-semibold text-walmart"
            onClick={() => {
              setSession(null);
              setAccountId(null);
              setPassword("");
              setError("");
            }}
          >
            Use a different login
          </button>
        </fieldset>
      ) : (
        <form className="mt-6 grid gap-4" onSubmit={(event) => void connect(event)}>
          <Field label="ParaBank username" value={username} autoComplete="username" onChange={setUsername} />
          <Field
            label="ParaBank password"
            type="password"
            value={password}
            autoComplete="current-password"
            onChange={setPassword}
          />
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <button
            type="submit"
            disabled={busy}
            className="h-12 rounded-full bg-walmart text-base font-bold text-white hover:bg-walmart-dark disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-600"
          >
            {busy ? "Contacting ParaBank…" : "Continue with ParaBank"}
          </button>
        </form>
      )}
      <button type="button" className="mt-3 text-sm font-semibold text-walmart" onClick={onBack}>
        Back to review
      </button>
    </section>
  );
}

function readError(payload: unknown) {
  if (payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string") {
    return payload.error;
  }
  return "ParaBank could not complete that request.";
}

function readLogin(payload: unknown): BankLogin | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as { firstName?: unknown; accounts?: unknown };
  if (!Array.isArray(record.accounts)) return null;
  const accounts = record.accounts.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const account = item as { id?: unknown; type?: unknown; balance?: unknown };
    if (typeof account.id !== "number" || typeof account.balance !== "number") return [];
    return [{ id: account.id, type: typeof account.type === "string" ? account.type : "ACCOUNT", balance: account.balance }];
  });
  if (accounts.length === 0) return null;
  return { firstName: typeof record.firstName === "string" ? record.firstName : "", accounts };
}

function readReceipt(payload: unknown): BillPayReceipt | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as { payeeName?: unknown; amount?: unknown; accountId?: unknown };
  if (typeof record.amount !== "number" || typeof record.accountId !== "number") return null;
  return {
    payeeName: typeof record.payeeName === "string" ? record.payeeName : STORE_PAYEE_NAME,
    amount: record.amount,
    accountId: record.accountId,
  };
}

function Totals({ subtotal, shipping, tax, total }: { subtotal: number; shipping: number; tax: number; total: number }) {
  return (
    <dl className="mt-6 space-y-2 text-sm">
      <Row label="Subtotal" value={formatMoney(subtotal)} />
      <Row label="Shipping" value={shipping === 0 ? "Free" : formatMoney(shipping)} />
      <Row label="Estimated tax" value={formatMoney(tax)} />
      <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
        <dt>Order total</dt>
        <dd>{formatMoney(total)}</dd>
      </div>
    </dl>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}

function StepLabel({ active, done, label }: { active: boolean; done: boolean; label: string }) {
  const color = active ? "text-walmart" : done ? "text-ink" : "text-muted";
  return <li className={color}>{label}</li>;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete: string;
}) {
  const id = label.toLowerCase().replace(/\s+/g, "-");
  return (
    <label className="block text-sm font-semibold" htmlFor={id}>
      {label}
      <input
        id={id}
        type={type}
        required
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`mt-1 ${fieldClass}`}
      />
    </label>
  );
}
