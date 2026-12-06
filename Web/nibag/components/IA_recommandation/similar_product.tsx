"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { titleFont } from "@/lib/categoryColors";
import ProductImage from "../ProductImage";
import Price from "../Price";
import AddToCartButton from "../AddToCartButton";

// suggestion par l'ai
export type Suggestion = {
  id: string;
  name: string;
  category: string;
  price_bells: number;
  stock?: number;
  color: string[];
  reason: string;
};


type Props = {
    productId: string;
    title?: string; 
};

export default function SimilarProducts({ productId, title = "Vous aimerez aussi"  }: Props) {
    console.log("RECO_API_URL =", process.env.RECO_API_URL);
    // produits non rejete par le user
    const [visibles, setVisibles] = useState<Suggestion[]>([]);
        
    useEffect(() => {
        fetch(`/api/ia/similar_product?product_id=${productId}`)
          .then((res) => res.json())
          .then(async (data) => {
            const produits = [];
            for (const s of data.items ?? []) {
              // la fiche du produit, à partir de son id
              const fiche = await fetch(`/api/products/${s.product_id}`).then((r) => r.json());
              produits.push({ ...fiche, reason: s.reason, color: ["#EFE6DA", "#0F3D2E"] });
            }
            setVisibles(produits);
          })
          .catch(() => setVisibles([]));
    }, [productId]);

    // si aucun produit, on n'affiche rien (APRÈS le useEffect)
    if (visibles.length === 0) return null;

    const rejeter = (id: string) => setVisibles(visibles.filter((s) => s.id !== id));

    return (
        <section aria-labelledby="similaires-titre" className="flex flex-col gap-4">
        <h2 id="similaires-titre" className={`${titleFont} text-[28px] leading-tight`}>
            {title}
        </h2>

        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {visibles.map((s) => (
            <li
                key={s.id}
                className="bg-white border border-[#E4E4DC] rounded-2xl p-3 flex flex-col gap-2"
            >
                <ProductImage id={s.id} name={s.name} color={s.color} />

                <Link href={`/produit/${s.id}`} className="font-bold leading-snug text-[#1C2420] hover:underline">
                {s.name}
                </Link>

                <span className="text-sm text-[#5B655F]">{s.category}</span>

                {/* rasion de pk ce produit */}
                <p className="text-sm text-[#3E4842] bg-[#F1F2EC] rounded-xl px-3 py-2">
                <span className="font-semibold">Pourquoi : </span>
                {s.reason}
                </p>

                <span className="font-bold text-xl text-[#0F3D2E] mt-auto">
                <Price value={s.price_bells} />
                </span>

                <AddToCartButton productId={s.id} stock={s.stock} />

                <button
                type="button"
                onClick={() => rejeter(s.id)}
                aria-label={`Ne plus proposer ${s.name}`}
                className="text-sm text-[#5B655F] underline self-center py-1 hover:text-[#1C2420]"
                >
                Ne plus proposer
                </button>
            </li>
            ))}
        </ul>
        </section>
    );
}