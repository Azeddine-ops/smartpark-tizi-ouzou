import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

type Db = NodePgDatabase<Record<string, never>>;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __smartparkDb?: Db;
};

function getConnectionString(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }
  return databaseUrl;
}

/** Pool créé à la demande : importer le module ne se connecte pas. */
export function getPool(): Pool {
  if (!globalForDb.__arenaNextJsPostgresqlPool) {
    globalForDb.__arenaNextJsPostgresqlPool = new Pool({
      connectionString: getConnectionString(),
    });
  }
  return globalForDb.__arenaNextJsPostgresqlPool;
}

function getDb(): Db {
  if (!globalForDb.__smartparkDb) {
    globalForDb.__smartparkDb = drizzle(getPool());
  }
  return globalForDb.__smartparkDb;
}

/**
 * Instance Drizzle paresseuse.
 * La connexion (et le contrôle de DATABASE_URL) n'a lieu qu'au premier accès,
 * ce qui permet d'importer les routes API dans des tests sans base de données.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
