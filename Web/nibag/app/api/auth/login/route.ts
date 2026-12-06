import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/session";

// POST /api/auth/login  { email, password, remember }
// "email" peut aussi être un identifiant de villageois de l'historique d'achats (ex. V-0322)
export async function POST(req: Request) {
  const { email, password, remember = true } = await req.json();
  const login = String(email ?? "").trim();
  const isVillagerId = /^V-\d+$/i.test(login);

  const { rows } = await db.query(
    `SELECT user_id, email, password_hash, first_name, last_name, role FROM flowshopper_users
     WHERE ${isVillagerId ? "user_id" : "email"} = $1`,
    [isVillagerId ? login.toUpperCase() : login.toLowerCase()],
  );
  const user = rows[0];

  // Compte legacy : villageois de l'historique, sans mot de passe -> connexion avec l'identifiant seul
  // (le sujet l'autorise : "a username without a password"). Un admin doit toujours donner son mot de passe.
  const legacy = isVillagerId && user && !user.password_hash && user.role === "villageois";

  // Si l'utilisateur n'existe pas ou que le mot de passe ne correspond pas on renvoie le meme message
  if (!legacy && (!user?.password_hash || !(await bcrypt.compare(String(password ?? ""), user.password_hash))))
    return NextResponse.json({ error: "Identifiant ou mot de passe incorrect" }, { status: 401 });

  await createSession(user.user_id, Boolean(remember));
  return NextResponse.json({
    id: user.user_id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
  });
}
