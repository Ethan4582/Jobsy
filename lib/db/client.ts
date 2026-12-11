import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@/lib/db/schema";

export type Database = DrizzleD1Database<typeof schema>;

const clients = new WeakMap<D1Database, Database>();

/** A typed Drizzle client over a D1 binding, reused for the binding's lifetime. */
export function database(binding: D1Database): Database {
  let client = clients.get(binding);
  if (!client) {
    client = drizzle(binding, { schema });
    clients.set(binding, client);
  }
  return client;
}

export { schema };
