import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";

// POST /api/auth/login  { email, password, remember }
export async function POST(req: Request) {
  const { email, password, remember = true } = await req.json();
  const { rows } = await db.query(
    "SELECT user_id, email, password_hash, first_name, last_name FROM flowshopper_users WHERE email = $1",
    [String(email ?? "").toLowerCase().trim()],
  );
  const user = rows[0];

  // Si l'utilisateur n'existe pas ou que le mot de passe ne correspond pas on renvoie le meme messageœ
  if (!user?.password_hash || !(await bcrypt.compare(String(password ?? ""), user.password_hash)))
    return NextResponse.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });

  await createSession(user.user_id, Boolean(remember));
  return NextResponse.json({
    id: user.user_id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
  });
}
