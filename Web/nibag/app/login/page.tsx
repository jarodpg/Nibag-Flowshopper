"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthSidebar from "../../components/AuthSideBar";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Patern pour les compte legacy
  const isVillagerId = /^V-\d+$/i.test(email.trim());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      if (!res.ok) {
        setError((await res.json()).error ?? "Erreur de connexion");
        return;
      }
      router.push("/");
    } catch {
      setError("Impossible de joindre le serveur");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-white">
      <AuthSidebar
        title="Content de vous revoir."
        subtitle="Connectez-vous pour retrouver votre panier, vos listes et des suggestions faites pour vous."
      />

      <main className="flex-1 flex flex-col items-center justify-start px-8 pt-28 pb-14 mt-18">
        <div className="w-full max-w-lg">
          {/* Switcher Connexion / Créer un compte */}
          <div className="flex p-1.5 bg-[#F7F7F2] rounded-full mb-12 border border-gray-200/60">
            <span className="flex-1 py-3 text-center text-base font-semibold rounded-full bg-[#0F3D2E] text-white shadow-xs">
              Connexion
            </span>
            <Link
              href="/register"
              className="flex-1 py-3 text-center text-base font-semibold rounded-full text-[#0F3D2E] hover:bg-white/60 transition"
            >
              Créer un compte
            </Link>
          </div>

          <h2 className="font-[family-name:var(--font-bricolage)] font-extrabold text-4xl text-[#0F3D2E] mb-2">
            Bon retour !
          </h2>
          <p className="text-base text-gray-500 mb-9">
            Retrouvez vos listes et vos habituels.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-[#0F3D2E] mb-2">
                Adresse e-mail ou identifiant villageois
              </label>
              <input
                id="email"
                type="text"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.fr ou V-0322"
                className="w-full px-4 py-3.5 rounded-xl border border-[#5B655F] text-black focus:outline-none focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]"
              />
            </div>

            {/* Mot de passe (pas demandé pour un identifiant villageois) */}
            <div hidden={isVillagerId}>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="password" className="text-sm font-semibold text-[#0F3D2E]">
                  Mot de passe
                </label>
                <Link href="#" className="text-sm font-semibold text-[#0F3D2E] underline">
                  Mot de passe oublié ?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required={!isVillagerId}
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
            </div>

            {/* Rester connecté */}
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="w-5 h-5 rounded accent-[#0F3D2E]"
              />
              <span className="text-sm font-medium text-[#0F3D2E]">Rester connecté</span>
            </label>

            {error && <p className="text-sm font-medium text-red-600">{error}</p>}

            {/* Bouton principal */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#0F3D2E] hover:bg-[#0F3D2E]/90 disabled:opacity-60 text-white font-semibold text-base rounded-full transition cursor-pointer"
            >
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>

          {/* Séparateur */}
          <div className="relative my-7 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200" />
            </div>
            <span className="relative bg-white px-4 text-sm text-gray-600">ou</span>
          </div>

          {/* Continuer sans compte */}
          <button
            type="button"
            onClick={() => router.push("/")}
            className="w-full py-4 border border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#F7F7F2] font-semibold text-base rounded-full transition cursor-pointer"
          >
            Continuer sans compte
          </button>

          <p className="text-center text-sm text-gray-500 mt-7">
            Pas encore de compte ?{" "}
            <Link href="/register" className="font-semibold text-[#0F3D2E] underline">
              Créer un compte
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}