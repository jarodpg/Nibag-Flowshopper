import { Suspense } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { colorOf } from "@/lib/categoryColors";
import Header from "@/components/Header";
import ProductDetail from "@/components/ProductDetail";

type Props = { params: Promise<{ id: string }> };

// Nom du produit sans sa quantité : "Driftwood Farms Brie cheese 200 g" -> "Driftwood Farms Brie cheese"
const baseName = (col: string) =>
  `regexp_replace(regexp_replace(${col}, '\\s+[0-9.,]+\\s*(x\\s*[0-9.,]+\\s*)?\\S*$', ''), '\\s+(pack of|[0-9]+-pack)$', '')`;

// Les autres formats d'un produit : même marque, même nom sans la quantité (la base n'est pas modifiée)
const FORMATS_SQL = `
  SELECT o.id, o.size, o.unit, o.price_bells
  FROM flowshopper_catalog o
  JOIN flowshopper_catalog p ON p.id = $1
  WHERE o.brand = p.brand AND ${baseName("o.name")} = ${baseName("p.name")}
  ORDER BY o.price_bells::numeric`;

// /produit/<id> : fiche d'un produit
export default function ProductPage({ params }: Props) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#1C2420]">
      {/* Lecture de l'adresse et de la base : Next demande un <Suspense> autour */}
      <Suspense>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}

async function ProductContent({ params }: Props) {
  const { id } = await params;
  const [product, categories, formats] = await Promise.all([
    db.query("SELECT * FROM flowshopper_catalog WHERE id = $1", [id]),
    db.query("SELECT DISTINCT category FROM flowshopper_catalog ORDER BY category"),
    db.query(FORMATS_SQL, [id]),
  ]);

  const p = product.rows[0];
  if (!p) notFound();
  const categoryNames: string[] = categories.rows.map((r) => r.category);

  return (
    <>
      <Header categories={categoryNames} activeCategory={p.category} />
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 pt-7 pb-16">
        <ProductDetail product={p} formats={formats.rows} color={colorOf(p.category, categoryNames)} />
      </main>
    </>
  );
}
