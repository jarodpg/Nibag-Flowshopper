import { titleFont } from "@/lib/categoryColors";

export type Product = { id: number; name: string; category: string; price_bells: number };

type Props = {
  product: Product;
  color: string[]; // [fond, texte] de la catégorie
};

export default function ProductCard({ product, color }: Props) {
  const [bg, fg] = color;
  return (
    <article className="bg-white border border-[#E4E4DC] rounded-2xl p-3 flex flex-col gap-2">
      <div
        style={{ background: bg, color: fg }}
        className={`${titleFont} aspect-square rounded-xl flex items-center justify-center text-5xl`}
      >
        {product.name.charAt(0)}
      </div>
      <h3 className="font-semibold text-[15px] leading-tight min-h-10">{product.name}</h3>
      <span className="text-[13px] text-[#5B655F]">{product.category}</span>
      <span className="font-bold text-lg text-[#0F3D2E]">{product.price_bells} €</span>
    </article>
  );
}
