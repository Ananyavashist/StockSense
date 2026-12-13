import { BankError, payBill } from "@/lib/parabank-server";

export async function POST(request: Request) {
  const body = await readBody(request);
  if (!body) return Response.json({ error: "Choose a ParaBank account to pay this order." }, { status: 400 });

  try {
    const receipt = await payBill(body.username, body.password, body.accountId, body.amountCents);
    return Response.json(receipt);
  } catch (error) {
    if (error instanceof BankError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "ParaBank could not complete that request." }, { status: 502 });
  }
}

async function readBody(request: Request) {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as {
      username?: unknown;
      password?: unknown;
      accountId?: unknown;
      amountCents?: unknown;
    };
    if (typeof record.username !== "string" || typeof record.password !== "string") return null;
    if (typeof record.accountId !== "number" || typeof record.amountCents !== "number") return null;
    return {
      username: record.username,
      password: record.password,
      accountId: record.accountId,
      amountCents: record.amountCents,
    };
  } catch {
    return null;
  }
}
