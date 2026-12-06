"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import CategoryGrid from "@/components/CategoryGrid";
import Avantages from "@/components/Avantages";
import ProductList from "@/components/ProductList";
import Pagination from "@/components/Pagination";
import { Product } from "@/components/ProductCard";
import PreferencesPopup from "@/components/PreferencesPopup";
import RecommendedForYou from "@/components/IA_recommandation/recommended_fy";
import BuyItAgain from "@/components/IA_recommandation/buy_it_again";
import TrendingUsuals from "@/components/IA_recommandation/trendind_usual";
import ColdStart from "@/components/IA_recommandation/cold_start";




// Contenu de la page d'accueil. Tout se lit dans l'adresse :
//   /                       -> accueil
//   /?q=lait                -> recherche
//   /?category=Boissons     -> rayon
//   /?q=                    -> tous les produits
//   ...&page=2              -> page de la liste
export default function HomeContent() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get("q");
  const category = params.get("category");
  const page = Number(params.get("page")) || 1;
  const isList = q !== null || category !== null;
  // ?preferences=1 juste après l'inscription, ou villageois connecté qui n'a jamais fait ses choix -> on ouvre la pop-up
  const [neverAsked, setNeverAsked] = useState(false);
  const showPreferences = params.get("preferences") !== null || neverAsked;

  const [categories, setCategories] = useState<string[]>([]);
  const [items, setItems] = useState<Product[]>([]);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then(setCategories);
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setNeverAsked(Boolean(data?.user) && data.user.consents === null))
      .catch(() => setNeverAsked(false));
  }, []);

  // Recharge la liste à chaque changement de l'adresse
  useEffect(() => {
    if (!isList) return;
    const search = new URLSearchParams({ q: q ?? "", page: String(page) });
    if (category) search.set("category", category);
    fetch(`/api/products?${search}`)
      .then((r) => r.json())
      .then((data) => {
        setItems(data.items || []);
        setPages(data.pages || 1);
        setTotal(data.total || 0);
      });
  }, [isList, q, category, page]);

  const openCategory = (c: string) => router.push(`/?${new URLSearchParams({ category: c })}`);

  const goToPage = (p: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(p));
    router.push(`/?${next}`);
  };

  const title = category || (q ? `Résultats pour « ${q} »` : "Tous les produits");

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#1C2420]">
      <Header categories={categories} activeCategory={category ?? ""} />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 pt-7 pb-16">
        {!isList && (
          <div className="flex flex-col gap-10">
            <Hero firstCategory={categories[0]} onAllProducts={() => router.push("/?q=")} onCategory={openCategory} />
            <CategoryGrid categories={categories} onCategory={openCategory} />
            <BuyItAgain/>
            <RecommendedForYou/>
            <TrendingUsuals/>
            <ColdStart/>
            <Avantages />
          </div>
        )}

        {isList && (
          <>
            <ProductList title={title} total={total} items={items} categories={categories} />
            <Pagination page={page} pages={pages} onChange={goToPage} />
          </>
        )}
      </main>

      {/* en fermant la pop-up on enlève ?preferences=1 de l'adresse */}
      {showPreferences && (
        <PreferencesPopup
          onClose={() => {
            setNeverAsked(false);
            if (params.has("preferences")) router.replace("/");
          }}
        />
      )}
    </div>
  );
}
