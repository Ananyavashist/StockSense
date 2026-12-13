import type { BankAccount, BankLogin, BillPayReceipt } from "./parabank";
import { STORE_PAYEE_NAME } from "./parabank";

const ORIGIN = "https://parabank.parasoft.com";
const USER_AGENT = "WalmartCloneDemo/1.0 (student hackathon storefront)";

const DEMO_USERNAME = "ajoss";
const DEMO_PASSWORD = "ajoss@hackathon";

const ALFRED = {
  firstName: "Alfred",
  lastName: "Joss",
  street: "123 N South Str",
  city: "San Francisco",
  state: "Indiana",
  zipCode: "95131",
  phoneNumber: "1234567890",
  ssn: "3216540987",
};

const STORE_PAYEE = {
  name: STORE_PAYEE_NAME,
  address: {
    street: "1200 Harbor Way",
    city: "Sacramento",
    state: "CA",
    zipCode: "95814",
  },
  phoneNumber: "9165550148",
  accountNumber: 12345,
};

export class BankError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function connectBank(username: string, password: string): Promise<BankLogin> {
  const customer = await loginOrRegister(username.trim(), password);
  const accounts = await fetchAccounts(customer.id);
  if (accounts.length === 0) {
    throw new BankError("This ParaBank customer has no accounts.");
  }
  return { firstName: customer.firstName, accounts };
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

  const customer = await loginOrRegister(username.trim(), password);
  const accounts = await fetchAccounts(customer.id);
  const account = accounts.find((item) => item.id === accountId);
  if (!account) {
    throw new BankError("That account is not on this ParaBank login.");
  }
  if (Math.round(account.balance * 100) < amountCents) {
    throw new BankError("That account balance is below the order total.");
  }

  const amount = (amountCents / 100).toFixed(2);
  const paid = await billPay(username.trim(), password, accountId, amount);
  return {
    payeeName: paid.payeeName || STORE_PAYEE_NAME,
    amount: paid.amount || Number(amount),
    accountId: paid.accountId || accountId,
  };
}

async function loginOrRegister(username: string, password: string) {
  const first = await login(username, password);
  if (first.ok) return first.customer;
  if (!first.unverified) throw new BankError(first.message, 502);
  if (username !== DEMO_USERNAME || password !== DEMO_PASSWORD) {
    throw new BankError("That username and password don't match.", 401);
  }

  const registered = await registerAlfred(password);
  if (registered === "exists") {
    throw new BankError("That username and password don't match.", 401);
  }
  if (registered === "failed") {
    throw new BankError("ParaBank could not open an account for this login.", 502);
  }

  const second = await login(username, password);
  if (!second.ok) throw new BankError(second.message, second.unverified ? 401 : 502);
  return second.customer;
}

async function login(username: string, password: string) {
  if (!username || !password) {
    return { ok: false as const, unverified: true, message: "Enter your ParaBank username and password." };
  }

  let response: Response;
  try {
    response = await fetch(
      `${ORIGIN}/parabank/services/bank/login/${encodeURIComponent(username)}/${encodeURIComponent(password)}`,
      { headers: { Accept: "application/json", "User-Agent": USER_AGENT }, cache: "no-store" },
    );
  } catch {
    return { ok: false as const, unverified: false, message: "ParaBank is not reachable right now." };
  }

  const text = await response.text();
  const customer = readCustomer(text);
  if (response.ok && customer) return { ok: true as const, customer };
  return {
    ok: false as const,
    unverified: isUnverified(response.status, text),
    message: safeMessage(text, password),
  };
}

async function registerAlfred(password: string) {
  const body = new URLSearchParams({
    "customer.firstName": ALFRED.firstName,
    "customer.lastName": ALFRED.lastName,
    "customer.address.street": ALFRED.street,
    "customer.address.city": ALFRED.city,
    "customer.address.state": ALFRED.state,
    "customer.address.zipCode": ALFRED.zipCode,
    "customer.phoneNumber": ALFRED.phoneNumber,
    "customer.ssn": ALFRED.ssn,
    "customer.username": DEMO_USERNAME,
    "customer.password": password,
    repeatedPassword: password,
  });

  let response: Response;
  try {
    response = await fetch(`${ORIGIN}/parabank/register.htm`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body,
      cache: "no-store",
    });
  } catch {
    return "failed" as const;
  }

  const text = await response.text();
  if (/already exists/i.test(text)) return "exists" as const;
  return "created" as const;
}

async function fetchAccounts(customerId: number): Promise<BankAccount[]> {
  let response: Response;
  try {
    response = await fetch(`${ORIGIN}/parabank/services/bank/customers/${customerId}/accounts`, {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      cache: "no-store",
    });
  } catch {
    throw new BankError("ParaBank is not reachable right now.", 502);
  }
  const text = await response.text();
  if (!response.ok) throw new BankError(safeMessage(text, DEMO_PASSWORD), 502);
  return readAccounts(text);
}

async function billPay(username: string, password: string, accountId: number, amount: string) {
  const basic = Buffer.from(`${username}:${password}`).toString("base64");
  const first = await postBillPay(accountId, amount, {
    Authorization: `Basic ${basic}`,
  });
  if (first.receipt) return first.receipt;
  if (first.status !== 401 && first.status !== 403) {
    throw new BankError(first.message, 502);
  }

  const cookie = await loginCookie(username, password);
  const second = await postBillPay(accountId, amount, { Cookie: cookie });
  if (second.receipt) return second.receipt;
  throw new BankError(second.message, 502);
}

async function postBillPay(accountId: number, amount: string, authHeaders: Record<string, string>) {
  const url = `${ORIGIN}/parabank/services_proxy/bank/billpay?accountId=${accountId}&amount=${encodeURIComponent(amount)}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT,
        ...authHeaders,
      },
      body: JSON.stringify(STORE_PAYEE),
      cache: "no-store",
    });
  } catch {
    return { ok: false, status: 502, receipt: null, message: "ParaBank is not reachable right now." };
  }

  const text = await response.text();
  const receipt = readReceipt(text, accountId, Number(amount));
  return {
    ok: response.ok,
    status: response.status,
    receipt: response.ok ? receipt : null,
    message: safeMessage(text, ""),
  };
}

async function loginCookie(username: string, password: string) {
  const jar = new Map<string, string>();
  const store = (response: Response) => {
    const cookies =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : [response.headers.get("set-cookie") ?? ""];
    for (const cookie of cookies) {
      const pair = cookie.split(";")[0] ?? "";
      const eq = pair.indexOf("=");
      if (eq > 0) jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
    }
  };
  const header = () => [...jar.entries()].map(([key, value]) => `${key}=${value}`).join("; ");

  const page = await fetch(`${ORIGIN}/parabank/login.htm`, {
    headers: { "User-Agent": USER_AGENT },
    cache: "no-store",
  });
  store(page);

  const posted = await fetch(`${ORIGIN}/parabank/login.htm`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": USER_AGENT,
      Cookie: header(),
    },
    body: new URLSearchParams({ username, password }),
    cache: "no-store",
  });
  store(posted);
  if (!jar.has("JSESSIONID")) {
    throw new BankError("ParaBank did not accept this login for payment.", 401);
  }
  return header();
}

function readCustomer(text: string) {
  const json = parseJson<Record<string, unknown>>(text);
  if (json && !Array.isArray(json)) {
    const id = Number(json.id);
    const firstName = typeof json.firstName === "string" ? json.firstName : "Customer";
    if (Number.isInteger(id) && id > 0) return { id, firstName };
  }
  const id = Number(text.match(/<id>(\d+)<\/id>/)?.[1]);
  const firstName = text.match(/<firstName>([^<]*)<\/firstName>/)?.[1] ?? "Customer";
  if (Number.isInteger(id) && id > 0) return { id, firstName };
  return null;
}

function readAccounts(text: string): BankAccount[] {
  const json = parseJson<unknown>(text);
  if (Array.isArray(json)) return json.flatMap(readAccount);
  if (json && typeof json === "object") {
    const record = json as { account?: unknown };
    if (Array.isArray(record.account)) return record.account.flatMap(readAccount);
    return readAccount(json);
  }
  const blocks = text.match(/<account>[\s\S]*?<\/account>/g) ?? [];
  return blocks.flatMap((block) => readAccount({
    id: block.match(/<id>(\d+)<\/id>/)?.[1],
    type: block.match(/<type>([^<]*)<\/type>/)?.[1],
    balance: block.match(/<balance>([^<]*)<\/balance>/)?.[1],
  }));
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

function readReceipt(text: string, accountId: number, amount: number): BillPayReceipt | null {
  const json = parseJson<Record<string, unknown>>(text);
  if (json && !Array.isArray(json)) {
    const paidAccount = Number(json.accountId);
    const paidAmount = Number(json.amount);
    const payeeName = typeof json.payeeName === "string" ? json.payeeName : STORE_PAYEE_NAME;
    return {
      accountId: Number.isInteger(paidAccount) && paidAccount > 0 ? paidAccount : accountId,
      amount: Number.isFinite(paidAmount) ? paidAmount : amount,
      payeeName,
    };
  }
  if (/<payeeName>|<billPay/i.test(text)) {
    return {
      accountId: Number(text.match(/<accountId>(\d+)<\/accountId>/)?.[1]) || accountId,
      amount: Number(text.match(/<amount>([^<]*)<\/amount>/)?.[1]) || amount,
      payeeName: text.match(/<payeeName>([^<]*)<\/payeeName>/)?.[1] || STORE_PAYEE_NAME,
    };
  }
  if (!text.trim()) return { accountId, amount, payeeName: STORE_PAYEE_NAME };
  return null;
}

function isUnverified(status: number, text: string) {
  if (readCustomer(text)) return false;
  if (/could not find|invalid username|could not be verified/i.test(text)) return true;
  return status === 400 || status === 401 || status === 404;
}

function safeMessage(text: string, secret: string) {
  const cleaned = text
    .replaceAll(secret, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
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
