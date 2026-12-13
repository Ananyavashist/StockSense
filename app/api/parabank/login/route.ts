import { BankError, connectBank } from "@/lib/parabank-server";

export async function POST(request: Request) {
  const body = await readBody(request);
  if (!body) return Response.json({ error: "Enter your ParaBank username and password." }, { status: 400 });

  try {
    const session = await connectBank(body.username, body.password);
    return Response.json(session);
  } catch (error) {
    return bankResponse(error);
  }
}

async function readBody(request: Request) {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as { username?: unknown; password?: unknown };
    if (typeof record.username !== "string" || typeof record.password !== "string") return null;
    return { username: record.username, password: record.password };
  } catch {
    return null;
  }
}

function bankResponse(error: unknown) {
  if (error instanceof BankError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json({ error: "ParaBank could not complete that request." }, { status: 502 });
}
