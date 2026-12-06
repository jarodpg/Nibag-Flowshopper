import Link from "next/link";
import { titleFont } from "@/lib/categoryColors";
import ProductImage from "./ProductImage";
import Price from "./Price";
import AddToCartButton from "./AddToCartButton";
import SimilarProducts from "./IA_recommandation/similar_product"

// Toutes les colonnes de flowshopper_catalog
export type ProductFull = {
  id: string;
  name: string;
  brand?: string;
  category: string;
  subcategory?: string;
  size?: string;
  unit?: string;
  price_bells: number;
  unit_price_bells?: number;
  unit_price_basis?: string;
  stock?: number;
  description?: string;
  labels?: string | string[];
  allergens?: string | string[];
  nutriscore?: string;
  energy_kcal?: number;
  fat_g?: number;
  saturated_fat_g?: number;
  sugars_g?: number;
  fiber_g?: number;
  protein_g?: number;
  salt_g?: number;
};

// Un format disponible du même produit (ex. 200 g et 400 g)
export type Format = { id: string; size: string; unit: string; price_bells: number };

type Props = {
  product: ProductFull;
  formats: Format[]; // tous les formats, produit affiché compris
  color: string[]; // [fond, texte] de la catégorie
};

// Couleurs officielles du Nutri-Score
const NUTRI_COLORS: Record<string, string> = {
  A: "#038141",
  B: "#85BB2F",
  C: "#FECB02",
  D: "#EE8100",
  E: "#E63E11",
};

// Texte noir sur B, C, D et E s
const NUTRI_DARK_TEXT = new Set(["B", "C", "D", "E"]);

// Lignes du tableau nutritionnel : [colonne, libellé, unité]
const NUTRITION: [keyof ProductFull, string, string][] = [
  ["energy_kcal", "Énergie", "kcal"],
  ["fat_g", "Matières grasses", "g"],
  ["saturated_fat_g", "dont acides gras saturés", "g"],
  ["sugars_g", "Sucres", "g"],
  ["fiber_g", "Fibres", "g"],
  ["protein_g", "Protéines", "g"],
  ["salt_g", "Sel", "g"],
];

// labels / allergens peuvent être une liste ou un texte
const toText = (v?: string | string[]) => (Array.isArray(v) ? v.join(", ") : v);

export default function ProductDetail({ product: p, formats, color }: Props) {
  const nutri = p.nutriscore?.toUpperCase();
  const labels = toText(p.labels);
  const allergens = toText(p.allergens);
  const nutrition = NUTRITION.filter(([key]) => p[key] != null);

  return (
    <div className="flex flex-col gap-8">
      {/* Fil d'Ariane */}
      <nav className="text-sm text-[#5B655F] flex gap-2 items-center flex-wrap">
        <Link href="/" className="text-[#0F3D2E] font-semibold underline">Accueil</Link>
        <span>/</span>
        <Link href={`/?${new URLSearchParams({ category: p.category })}`} className="text-[#0F3D2E] font-semibold underline">
          {p.category}
        </Link>
        <span>/</span>
        <span className="text-[#1C2420] font-semibold">{p.name}</span>
      </nav>

      <div className="grid md:grid-cols-[400px_1fr] gap-8">
        <ProductImage id={p.id} name={p.name} color={color} big />

        {/* Infos principales */}
        <div className="flex flex-col gap-4">
          <span className="text-sm font-bold uppercase tracking-wider text-[#5B655F]">
            {p.category}
            {p.subcategory && ` · ${p.subcategory}`}
          </span>
          <h1 className={`${titleFont} text-[40px] leading-tight`}>{p.name}</h1>
          <span className="text-[#5B655F]">
            {[p.brand, p.size].filter(Boolean).join(" · ")}
          </span>

          <div className="flex items-baseline gap-3">
            <span className="font-bold text-3xl text-[#0F3D2E]"><Price value={p.price_bells} /></span>
            {p.unit_price_bells != null && (
              <span className="text-[#5B655F]">
                <Price value={p.unit_price_bells} /> {p.unit_price_basis || `/ ${p.unit}`}
              </span>
            )}
          </div>

          {/* Formats disponibles : chaque format est un produit à part (son propre id) */}
          {formats.length > 1 && (
            <div className="flex flex-col gap-2">
              <span className="font-bold">Format</span>
              <div className="flex gap-2 flex-wrap">
                {formats.map((f) => (
                  <Link
                    key={f.id}
                    href={`/produit/${f.id}`}
                    aria-current={f.id === p.id ? "page" : undefined}
                    className={`rounded-xl border-[1.5px] px-4 py-2 font-semibold ${
                      f.id === p.id
                        ? "border-[#0F3D2E] bg-[#EEF3EF] text-[#0F3D2E]"
                        : "border-[#D5D8CE] bg-white hover:border-[#0F3D2E]"
                    }`}
                  >
                    {f.size} {f.unit} · <Price value={f.price_bells} />
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* bouton ajouter au panier */}
          <div className="max-w-xs">
            <AddToCartButton productId={p.id} stock={p.stock} />
          </div>

          <div className="flex gap-2 flex-wrap">
            {nutri && (
              <span style={{ background: NUTRI_COLORS[nutri] ?? "#5B655F" }} className={`${NUTRI_DARK_TEXT.has(nutri) ? "text-black" : "text-white"} font-bold text-sm rounded-full px-3 py-1.5`}>
                Nutri-Score {nutri}
              </span>
            )}
            {p.stock != null && (
              <span className={`font-semibold text-sm rounded-full px-3 py-1.5 ${p.stock > 0 ? "bg-[#E3F0D5] text-[#2B571C]" : "bg-[#F9E1E1] text-[#861B28]"}`}>
                {p.stock > 0 ? `En stock (${p.stock})` : "Rupture de stock"}
              </span>
            )}
            {labels && <span className="bg-[#F1F2EC] font-semibold text-sm rounded-full px-3 py-1.5">{labels}</span>}
          </div>

          {p.description && (
            <div className="flex flex-col gap-1.5">
              <span className="font-bold">Description</span>
              <p className="text-[#3E4842] leading-relaxed">{p.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Allergènes + nutrition */}
      <div className="grid md:grid-cols-2 gap-4">
        {allergens && (
          <section className="bg-white border border-[#E4E4DC] rounded-2xl p-5 flex flex-col gap-2">
            <h2 className="font-bold text-lg">Allergènes</h2>
            <p className="text-[#3E4842]">{allergens}</p>
          </section>
        )}

        {nutrition.length > 0 && (
          <section className="bg-white border border-[#E4E4DC] rounded-2xl p-5 flex flex-col gap-2">
            <h2 className="font-bold text-lg">Valeurs nutritionnelles (pour 100 g)</h2>
            <table className="w-full text-sm">
              <tbody>
                {nutrition.map(([key, label, unit]) => (
                  <tr key={key} className="border-b border-[#E4E4DC] last:border-0">
                    <td className="py-2">{label}</td>
                    <td className="py-2 text-right font-semibold">{String(p[key])} {unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      <div>
        <SimilarProducts productId={p.id} />
      </div>
    </div>
  );
}
