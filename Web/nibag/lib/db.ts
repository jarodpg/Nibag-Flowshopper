import { Pool, types } from "pg";

// Les bigint (prix, stock, quantités, count) arrivent en texte par défaut : on les lit comme des nombres
types.setTypeParser(types.builtins.INT8, Number);

// Toute les conection passe par ICI
const globalForDb = globalThis as unknown as { pool?: Pool };

export const db = globalForDb.pool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForDb.pool = db;
