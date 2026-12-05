"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaSearch, FaUser } from "react-icons/fa";
import { titleFont } from "@/lib/categoryColors";

type Props = {
  categories: string[];
  activeCategory: string;
};

// Nom par defau pour les compte lagacy 
const LEGACY_LABEL = "Compte legacy";

type User = { id: string; firstName: string | null };

export default function Header({ categories, activeCategory }: Props) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [user, setUser] = useState<User | null>(null);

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

        <form onSubmit={submit} className="flex flex-1 min-w-60 items-center gap-2 bg-[#F1F2EC] rounded-full py-1 pr-1 pl-4">
          <FaSearch className="text-[#5B655F] shrink-0" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher un produit, une marque…"
            className="flex-1 bg-transparent text-[15px] min-h-10 outline-none placeholder:text-[#5B655F]"
          />
          <button type="submit" className="rounded-full bg-[#0F3D2E] hover:bg-[#145A43] text-white font-semibold text-[15px] px-5 min-h-10">
            Rechercher
          </button>
        </form>

        {user ? (
          <span className="flex items-center gap-2 text-[#0F3D2E] font-semibold text-[15px] px-2 min-h-11">
            <FaUser aria-hidden /> {user.firstName || `${LEGACY_LABEL} ${user.id}`}
          </span>
        ) : (
          <Link
            href="/login"
            className="flex items-center gap-2 rounded-full border-[1.5px] border-[#0F3D2E] text-[#0F3D2E] font-semibold text-[15px] px-5 min-h-11 hover:bg-[#EEF3EF]"
          >
            <FaUser /> Se connecter
          </Link>
        )}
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
