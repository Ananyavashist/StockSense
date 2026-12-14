import type { BankAccount, BankLogin, BillPayReceipt } from "./parabank";
import { STORE_PAYEE_NAME } from "./parabank";

const ORIGIN = "https://parabank-clone-hackathon.vercel.app";

const STORE_PAYEE = {
  name: STORE_PAYEE_NAME,
  street: "1200 Harbor Way",
  city: "Sacramento",
  state: "CA",
  zip: "95814",
  phone: "9165550148",
  account: "12345",
};

export class BankError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function connectBank(username: string, password: string): Promise<BankLogin> {
  const user = username.trim();
  if (!user || !password) {
    throw new BankError("Enter your ParaBank username and password.");
  }

  const customer = await bankFetch("/api/v1/customer", user, password);
  if (customer.status === 401) {
    throw new BankError("That username and password don't match.", 401);
  }
  if (!customer.ok) throw new BankError(errorMessage(customer.text), 502);

  const accountsResponse = await bankFetch("/api/v1/accounts", user, password);
  if (!accountsResponse.ok) throw new BankError(errorMessage(accountsResponse.text), 502);
  const accounts = readAccounts(accountsResponse.text);
  if (accounts.length === 0) {
    throw new BankError("This ParaBank customer has no accounts.");
  }

  return { firstName: readFirstName(customer.text), accounts };
}

export async function payBill(
  username: string,
  password: string,
  accountId: number,
  amountCents: number,
): Promise<BillPayReceipt> {
  if (!Number.isInteger(accountId) || accountId < 1) {
    throw new BankError("Choose a ParaBank account.");
  }
  if (!Number.isInteger(amountCents) || amountCents < 1) {
    throw new BankError("The order total is not ready to pay.");
  }

  const user = username.trim();
  const login = await connectBank(user, password);
  const account = login.accounts.find((item) => item.id === accountId);
  if (!account) {
    throw new BankError("That account is not on this ParaBank login.");
  }
  if (Math.round(account.balance * 100) < amountCents) {
    throw new BankError("That account balance is below the order total.");
  }

  const amount = (amountCents / 100).toFixed(2);
  const paid = await bankFetch("/api/v1/billpay", user, password, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fromAccountId: accountId,
      amount,
      payee: STORE_PAYEE,
    }),
  });
  if (paid.status === 401) {
    throw new BankError("That username and password don't match.", 401);
  }
  if (!paid.ok) throw new BankError(errorMessage(paid.text), 502);

  return readReceipt(paid.text, accountId, Number(amount));
}

async function bankFetch(path: string, username: string, password: string, init: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(`${ORIGIN}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`,
        ...init.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new BankError("ParaBank is not reachable right now.", 502);
  }
  return { ok: response.ok, status: response.status, text: await response.text() };
}

function readFirstName(text: string) {
  const json = parseJson<Record<string, unknown>>(text);
  if (!json || Array.isArray(json)) return "Customer";
  if (typeof json.firstName === "string" && json.firstName) return json.firstName;
  const nested = json.customer;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    const name = (nested as { firstName?: unknown }).firstName;
    if (typeof name === "string" && name) return name;
  }
  return "Customer";
}

function readAccounts(text: string): BankAccount[] {
  const json = parseJson<unknown>(text);
  if (Array.isArray(json)) return json.flatMap(readAccount);
  if (json && typeof json === "object") {
    const record = json as { accounts?: unknown; account?: unknown };
    if (Array.isArray(record.accounts)) return record.accounts.flatMap(readAccount);
    if (Array.isArray(record.account)) return record.account.flatMap(readAccount);
    return readAccount(json);
  }
  return [];
}

function readAccount(raw: unknown): BankAccount[] {
  if (!raw || typeof raw !== "object") return [];
  const record = raw as { id?: unknown; type?: unknown; balance?: unknown };
  const id = Number(record.id);
  const balance = Number(record.balance);
  const type = typeof record.type === "string" && record.type ? record.type : "ACCOUNT";
  if (!Number.isInteger(id) || id < 1 || !Number.isFinite(balance)) return [];
  return [{ id, type, balance }];
}

function readReceipt(text: string, accountId: number, amount: number): BillPayReceipt {
  const json = parseJson<Record<string, unknown>>(text);
  if (json && !Array.isArray(json)) {
    const paidAccount = Number(json.accountId ?? json.fromAccountId);
    const paidAmount = Number(json.amount);
    const payee = json.payee;
    const nestedName =
      payee && typeof payee === "object" && !Array.isArray(payee)
        ? (payee as { name?: unknown }).name
        : undefined;
    const payeeName =
      typeof json.payeeName === "string"
        ? json.payeeName
        : typeof nestedName === "string"
          ? nestedName
          : STORE_PAYEE_NAME;
    return {
      accountId: Number.isInteger(paidAccount) && paidAccount > 0 ? paidAccount : accountId,
      amount: Number.isFinite(paidAmount) ? paidAmount : amount,
      payeeName,
    };
  }
  return { accountId, amount, payeeName: STORE_PAYEE_NAME };
}

function errorMessage(text: string) {
  const json = parseJson<Record<string, unknown>>(text);
  const message = json && typeof json.error === "string" ? json.error : "";
  const cleaned = message.replace(/\s+/g, " ").trim();
  if (!cleaned || /<!doctype|<html/i.test(text)) return "ParaBank could not complete that request.";
  return cleaned.slice(0, 180);
}

function parseJson<T>(text: string): T | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    return null;
  }
}
