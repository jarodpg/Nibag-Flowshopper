"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import CategoryGrid from "@/components/CategoryGrid";
import Avantages from "@/components/Avantages";
import ProductList from "@/components/ProductList";
import Pagination from "@/components/Pagination";
import { Product } from "@/components/ProductCard";

export default function Home() {
  const [categories, setCategories] = useState<string[]>([]);
  const [view, setView] = useState<"home" | "list">("home");
  // Liste affichée : filtre + pagination
  const [items, setItems] = useState<Product[]>([]);
  const [filter, setFilter] = useState({ q: "", category: "" });
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then(setCategories);
  }, []);

  // Charge une page de produits et affiche la vue "liste"
  const load = async (q: string, category: string, pageNum: number) => {
    const params = new URLSearchParams({ q, page: String(pageNum) });
    if (category) params.set("category", category);
    const data = await (await fetch(`/api/products?${params}`)).json();
    setItems(data.items || []);
    setPages(data.pages || 1);
    setTotal(data.total || 0);
    setPage(pageNum);
    setFilter({ q, category });
    setView("list");
    window.scrollTo(0, 0);
  };

  const openCategory = (c: string) => load("", c, 1);
  const goHome = () => setView("home");

  const title = filter.category || (filter.q ? `Résultats pour « ${filter.q} »` : "Tous les produits");

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#1C2420]">
      <Header
        categories={categories}
        activeCategory={view === "list" ? filter.category : ""}
        onSearch={(q) => load(q, "", 1)}
        onCategory={openCategory}
        onHome={goHome}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 pt-7 pb-16">
        {view === "home" && (
          <div className="flex flex-col gap-10">
            <Hero firstCategory={categories[0]} onAllProducts={() => load("", "", 1)} onCategory={openCategory} />
            <CategoryGrid categories={categories} onCategory={openCategory} />
            <Avantages />
          </div>
        )}

        {view === "list" && (
          <>
            <ProductList title={title} total={total} items={items} categories={categories} onHome={goHome} />
            <Pagination page={page} pages={pages} onChange={(p) => load(filter.q, filter.category, p)} />
          </>
        )}
      </main>
    </div>
  );
}
