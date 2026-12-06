"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthSidebar from "../../components/AuthSideBar";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, email, password }),
      });
      if (!res.ok) {
        setError((await res.json()).error ?? "Erreur lors de l'inscription");
        return;
      }
      // compte créé : on va sur l'accueil, qui ouvre la pop-up des préférences
      router.push("/?preferences=1");
    } catch {
      setError("Impossible de joindre le serveur");
    } finally {
      setLoading(false);
    }
  }

  const getStrength = (pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
    return score;
  };

  const strength = getStrength(password);

  return (
    <div className="flex min-h-screen bg-white">
      <AuthSidebar
        title="Rejoignez NIBAG, tout est dans le sac."
        subtitle="Créez votre compte et faites vos courses en ligne."
      />

     <main className="flex-1 flex flex-col items-center justify-start px-8 pt-28 pb-14 mt-18">
        <div className="w-full max-w-lg">
          {/* Switcher Connexion / Créer un compte */}
          <div className="flex p-1.5 bg-[#F7F7F2] rounded-full mb-12 border border-gray-200/60">
            <Link
              href="/login"
              className="flex-1 py-3 text-center text-base font-semibold rounded-full text-[#0F3D2E] hover:bg-white/60 transition"
            >
              Connexion
            </Link>
            <span className="flex-1 py-3 text-center text-base font-semibold rounded-full bg-[#0F3D2E] text-white shadow-xs">
              Créer un compte
            </span>
          </div>

          <h2 className="font-[family-name:var(--font-bricolage)] font-extrabold text-4xl text-[#0F3D2E] mb-2">
            Bienvenue chez NIBAG
          </h2>
          <p className="text-base text-gray-500 mb-9">
            Créez votre compte en 30 secondes.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Prénom / Nom */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstname" className="block text-sm font-semibold text-[#0F3D2E] mb-2">
                  Prénom
                </label>
                <input
                  id="firstname"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Gérôme"
                  type="text"
                  className="w-full px-4 py-3.5 rounded-xl border border-[#5B655F] text-black focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]"
                />
              </div>
              <div>
                <label htmlFor="lastname" className="block text-sm font-semibold text-[#0F3D2E] mb-2">
                  Nom
                </label>
                <input
                  id="lastname"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Hannier"
                  type="text"
                  className="w-full px-4 py-3.5 rounded-xl border border-[#5B655F] text-black focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="block text-sm font-semibold text-[#0F3D2E] mb-2">
                Adresse e-mail
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.fr"
                className="w-full px-4 py-3.5 rounded-xl border border-[#5B655F] text-black focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]"
              />
            </div>

            {/* Mot de passe + jauge */}
            <div>
              <label htmlFor="reg-password" className="block text-sm font-semibold text-[#0F3D2E] mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 pr-28 rounded-xl border border-[#5B655F] text-black focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 px-3.5 py-2 bg-[#F7F7F2] hover:bg-gray-200 text-sm font-semibold text-[#0F3D2E] rounded-lg transition cursor-pointer"
                >
                  {showPassword ? "Masquer" : "Afficher"}
                </button>
              </div>

              {/* 4 segments de force du mot de passe */}
              <div className="grid grid-cols-4 gap-2.5 mt-3">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1.5 rounded-full transition-colors ${
                      strength >= level ? "bg-[#0F3D2E]" : "bg-gray-200"
                    }`}
                  />
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                8 caractères minimum, avec un chiffre et un symbole.
              </p>
            </div>

            {/* Checkbox RGPD / CGV */}
            <div className="pt-1">
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" required className="mt-0.5 w-5 h-5 rounded accent-[#0F3D2E]" />
                <span className="text-sm text-gray-600 leading-snug">
                  J&apos;accepte les conditions générales de vente et la politique de{" "}
                  <Link href="/confidentialite" className="underline text-[#0F3D2E] font-medium">
                    confidentialité
                  </Link>
                  .
                </span>
              </label>
            </div>

            {error && <p className="text-sm font-medium text-red-600">{error}</p>}

            {/* Bouton principal */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0F3D2E] hover:bg-[#0F3D2E]/90 disabled:opacity-60 text-white font-semibold text-base rounded-full transition cursor-pointer mt-2"
            >
              {loading ? "Création..." : "Créer mon compte"}
            </button>
          </form>

          {/* Séparateur */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <span className="relative bg-white px-4 text-sm text-gray-600">ou</span>
          </div>

          <p className="text-center text-sm text-gray-500 mt-7">
            Déjà client ?{" "}
            <Link href="/login" className="font-semibold text-[#0F3D2E] underline">
              Se connecter
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}