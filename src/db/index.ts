import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { safeEnv } from "../lib/env.ts";

export const pool = new Pool({
  connectionString: safeEnv.DATABASE_URL,
});

export const db = drizzle({ client: pool });
