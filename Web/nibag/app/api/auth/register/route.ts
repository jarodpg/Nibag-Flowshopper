import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";

// POST /api/auth/register  { email, password, firstName, lastName }
export async function POST(req: Request) {
  const { email, password, firstName, lastName } = await req.json();
  const cleanEmail = String(email ?? "").toLowerCase().trim();

  if (!cleanEmail || typeof password !== "string" || password.length < 8)
    return NextResponse.json({ error: "Email et mot de passe (8 caractères min.) requis" }, { status: 400 });

  const exists = await db.query("SELECT 1 FROM flowshopper_users WHERE email = $1", [cleanEmail]);
  if (exists.rowCount)
    return NextResponse.json({ error: "Un compte existe déjà avec cet email" }, { status: 409 });

  const userId = crypto.randomUUID();
  await db.query(
    `INSERT INTO flowshopper_users (user_id, email, password_hash, first_name, last_name)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, cleanEmail, await bcrypt.hash(password, 10), firstName || null, lastName || null],
  );

  await createSession(userId);
  return NextResponse.json(
    { id: userId, email: cleanEmail, firstName: firstName || null, lastName: lastName || null },
    { status: 201 },
  );
}
