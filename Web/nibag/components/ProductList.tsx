import { colorOf, titleFont } from "@/lib/categoryColors";
import ProductCard, { Product } from "./ProductCard";

type Props = {
  title: string;
  total: number;
  items: Product[];
  categories: string[];
  onHome: () => void;
};

export default function ProductList({ title, total, items, categories, onHome }: Props) {
  return (
    <div className="flex flex-col gap-5">
      {/* Fil d'Ariane */}
      <nav className="text-sm text-[#5B655F] flex gap-2 items-center">
        <button onClick={onHome} className="text-[#0F3D2E] font-semibold underline">Accueil</button>
        <span>/</span>
        <span className="text-[#1C2420] font-semibold">{title}</span>
      </nav>

      <div className="flex flex-col gap-1">
        <h1 className={`${titleFont} text-[40px]`}>{title}</h1>
        <span className="text-[15px] text-[#5B655F]">{total} produits</span>
      </div>

      {items.length === 0 && (
        <div className="bg-white border border-[#E4E4DC] rounded-2xl p-10 flex flex-col items-center gap-2 text-center">
          <span className="font-bold text-lg">Aucun produit ne correspond.</span>
          <span className="text-[#5B655F]">Essayez un autre mot ou une autre catégorie.</span>
          <button onClick={onHome} className="mt-2 rounded-full bg-[#0F3D2E] text-white font-semibold px-5 min-h-11">
            Retour à l&apos;accueil
          </button>
        </div>
      )}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-4">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} color={colorOf(p.category, categories)} />
        ))}
      </div>
    </div>
  );
}
