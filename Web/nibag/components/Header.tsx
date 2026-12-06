"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaSearch, FaShoppingCart, FaUser } from "react-icons/fa";
import { titleFont } from "@/lib/categoryColors";
import { useCart } from "@/components/CartContext";
import UserMenu from "@/components/UserMenu";

type Props = {
  categories: string[];
  activeCategory: string;
};

// Nom par defau pour les compte lagacy 
const LEGACY_LABEL = "Compte legacy";

type User = { id: string; firstName: string | null; isAdmin: boolean };

export default function Header({ categories, activeCategory }: Props) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [user, setUser] = useState<User | null>(null);
  // le panier, pour afficher le nombre d'articles sur l'icône
  const { cart } = useCart();

  // Utilisateur connecté 
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setUser(data?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/?${new URLSearchParams({ q })}`);
  };

  return (
    <header className="sticky top-0 z-10 bg-white border-b border-[#E4E4DC]">
      <div className="max-w-[1280px] mx-auto px-6 py-3.5 flex items-center gap-5 flex-wrap">
        <Link href="/" onClick={() => setQ("")} className="flex items-center gap-2.5">
          <Image src="/NigbagLogoVert.png" alt="Logo NIBAG" width={44} height={44} className="rounded-xl" priority />
          <span className={`${titleFont} text-[30px] tracking-tight text-[#0F3D2E]`}>nibag</span>
        </Link>

        <form role="search" onSubmit={submit} className="flex flex-1 min-w-60 items-center gap-2 bg-[#F1F2EC] rounded-full py-1 pr-1 pl-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0F3D2E]">
          <FaSearch aria-hidden className="text-[#5B655F] shrink-0" />
          <input
            type="search"
            aria-label="Rechercher un produit"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher un produit, une marque…"
            className="flex-1 bg-transparent text-[15px] min-h-11 outline-none placeholder:text-[#5B655F]"
          />
          <button type="submit" className="rounded-full bg-[#0F3D2E] hover:bg-[#145A43] text-white font-semibold text-[15px] px-5 min-h-11">
            Rechercher
          </button>
        </form>

        {user ? (
          <UserMenu label={user.firstName || `${LEGACY_LABEL} ${user.id}`} isStaff={user.isAdmin} />
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-full border-[1.5px] border-[#0F3D2E] text-[#0F3D2E] font-semibold text-[15px] px-5 min-h-11 hover:bg-[#EEF3EF]"
          >
            <FaUser /> Se connecter
          </Link>
        )}

        {/* icône du panier avec le nombre d'articles (badge caché si panier vide) */}
        <Link
          href="/panier"
          aria-label={`Panier, ${cart.count} article(s)`}
          className="relative flex items-center justify-center rounded-full text-[#0F3D2E] min-h-11 min-w-11 hover:bg-[#EEF3EF]"
        >
          <FaShoppingCart className="text-2xl" />
          {cart.count > 0 && (
            <span className="absolute -top-1 -right-1 rounded-full bg-[#F28C28] text-white text-xs font-bold min-w-5 h-5 px-1 flex items-center justify-center">
              {cart.count}
            </span>
          )}
        </Link>
      </div>

      {/* Rayons */}
      <nav className="max-w-[1280px] mx-auto px-6 pb-1.5 flex gap-4 overflow-x-auto">
        {categories.map((c) => (
          <Link
            key={c}
            href={`/?${new URLSearchParams({ category: c })}`}
            onClick={() => setQ("")}
            className={`whitespace-nowrap font-semibold text-sm min-h-11 hover:underline ${
              activeCategory === c ? "text-[#0F3D2E] underline" : ""
            }`}
          >
            {c}
          </Link>
        ))}
      </nav>
    </header>
  );
}
