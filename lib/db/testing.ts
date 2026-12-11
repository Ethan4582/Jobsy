/**
 * Test-only: a D1-compatible binding over Node's built-in SQLite with every
 * migration applied, so queries run against the real schema, indexes and
 * full-text triggers instead of a hand-written fake.
 */
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

type Params = SQLInputValue[];
const normalise = (params: unknown[]): Params => params.map((value) => (typeof value === "boolean" ? Number(value) : value === undefined ? null : value) as SQLInputValue);

class Statement {
  constructor(private readonly db: DatabaseSync, private readonly query: string, private readonly params: Params = []) {}
  bind(...params: unknown[]) {
    return new Statement(this.db, this.query, normalise(params));
  }
  async all<T = Record<string, unknown>>() {
    return { results: this.db.prepare(this.query).all(...this.params) as T[], success: true, meta: {} };
  }
  async raw<T = unknown[]>() {
    const statement = this.db.prepare(this.query);
    statement.setReturnArrays(true);
    return statement.all(...this.params) as T[];
  }
  async first<T = Record<string, unknown>>(column?: string) {
    const row = this.db.prepare(this.query).get(...this.params) as Record<string, unknown> | undefined;
    return (row ? (column ? row[column] : row) : null) as T | null;
  }
  async run() {
    const result = this.db.prepare(this.query).run(...this.params);
    return { success: true, results: [], meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid) } };
  }
}

export function testD1(): { binding: D1Database; sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync("migrations").filter((name) => name.endsWith(".sql")).sort()) sqlite.exec(readFileSync(`migrations/${file}`, "utf8"));
  const binding = {
    prepare: (query: string) => new Statement(sqlite, query),
    batch: async (statements: Statement[]) => Promise.all(statements.map((statement) => statement.all())),
    exec: async (query: string) => { sqlite.exec(query); return { count: 1, duration: 0 }; },
  };
  return { binding: binding as unknown as D1Database, sqlite };
}
