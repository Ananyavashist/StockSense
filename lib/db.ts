import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export class MissingDatabaseError extends Error {
  constructor() {
    super("Database is not configured.");
  }
}

export function databaseUrl() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

let client: NeonQueryFunction<false, false> | null = null;

export function sql() {
  const url = databaseUrl();
  if (!url) throw new MissingDatabaseError();
  client ??= neon(url);
  return client;
}
