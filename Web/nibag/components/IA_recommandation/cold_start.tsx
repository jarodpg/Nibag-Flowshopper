"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { titleFont } from "@/lib/categoryColors";
import ProductImage from "../ProductImage";
import Price from "../Price";
import AddToCartButton from "../AddToCartButton";

// suggestion par l'ia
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
  title?: string;
};

// suggestions pour un NOUVEAU villageois (aucune commande), à partir de ses préférences déclarées
export default function ColdStart({ title = "Bienvenue ! Nos suggestions pour commencer" }: Props) {
  const [produits, setProduits] = useState<Suggestion[]>([]);
  const [retires, setRetires] = useState<string[]>([]);

  useEffect(() => {
    fetch(`/api/ia/cold_start`)
      .then((res) => res.json())
      .then(async (data) => {
        const liste = [];
        for (const s of data.items ?? []) {
          // la fiche du produit, à partir de son id
          const fiche = await fetch(`/api/products/${s.product_id}`).then((r) => r.json());
          liste.push({ ...fiche, reason: s.reason, color: ["#EFE6DA", "#0F3D2E"] });
        }
        setProduits(liste);
      })
      .catch(() => setProduits([]));
  }, []);

  // les 5 premiers produits non retirés : quand on en retire un, le suivant prend sa place
  const visibles = produits.filter((s) => !retires.includes(s.id)).slice(0, 5);
  const rejeter = (id: string) => setRetires([...retires, id]);

  // villageois avec historique, visiteur, ou ia indisponible : on n'affiche rien
  if (visibles.length === 0) return null;

  return (
    <section aria-labelledby="cold-start-titre" className="flex flex-col gap-4">
      <div>
        <h2 id="cold-start-titre" className={`${titleFont} text-[28px] leading-tight`}>
          {title}
        </h2>
        <p className="text-sm text-[#5B655F]">
            {"Choisies d'après les préférences que vous avez indiquées. Vous pouvez les modifier à tout moment dans votre profil."}
        </p>
      </div>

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

            {/* raison de pourquoi ce produit */}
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