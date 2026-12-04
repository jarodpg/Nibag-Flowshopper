import Link from "next/link";
import ProductImage from "./ProductImage";
import Price from "./Price";

export type Product = { id: string; name: string; category: string; price_bells: number };

type Props = {
  product: Product;
  color: string[]; // [fond, texte] de la catégorie
};

export default function ProductCard({ product, color }: Props) {
  return (
    <Link
      href={`/produit/${product.id}`}
      className="bg-white border border-[#E4E4DC] rounded-2xl p-3 flex flex-col gap-2 text-left hover:border-[#0F3D2E]"
    >
      <ProductImage id={product.id} name={product.name} color={color} />
      <h3 className="font-semibold text-[15px] leading-tight min-h-10">{product.name}</h3>
      <span className="text-[13px] text-[#5B655F]">{product.category}</span>
      <span className="font-bold text-lg text-[#0F3D2E]"><Price value={product.price_bells} /></span>
    </Link>
  );
}
