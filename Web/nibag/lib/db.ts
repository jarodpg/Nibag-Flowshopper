import { Pool } from "pg";

// Toute les conection passe par ICI
const globalForDb = globalThis as unknown as { pool?: Pool };

export const db = globalForDb.pool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForDb.pool = db;
