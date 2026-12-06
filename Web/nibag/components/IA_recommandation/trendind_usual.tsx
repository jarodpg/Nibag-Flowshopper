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

// fonction pour completer la liste avec les infos ncecessaire
async function completer(items: { product_id: string; reason: string }[] = []) {
  const liste: Suggestion[] = [];
  for (const s of items) {
    const fiche = await fetch(`/api/products/${s.product_id}`).then((r) => r.json());
    liste.push({ ...fiche, reason: s.reason, color: ["#EFE6DA", "#0F3D2E"] });
  }
  return liste;
}

// pour creer unc olonne avec un titre produits etc etc 
function Colonne({ id, title, sousTitre, produits }: {
  id: string;
  title: string;
  sousTitre: string;
  produits: Suggestion[];
}) {
  const [retires, setRetires] = useState<string[]>([]);


  const visibles = produits.filter((s) => !retires.includes(s.id)).slice(0, 5);
  const rejeter = (pid: string) => setRetires([...retires, pid]);

  if (visibles.length === 0) return null;

  return (
    <section
      aria-labelledby={id}
      className="bg-white border border-[#E4E4DC] rounded-2xl p-5 flex flex-col gap-4"
    >
      <div>
        <h2 id={id} className={`${titleFont} text-[26px] leading-tight`}>{title}</h2>
        <p className="text-sm text-[#5B655F]">{sousTitre}</p>
      </div>

      <ol className="flex flex-col divide-y divide-[#E4E4DC]">
        {visibles.map((s, rang) => (
          <li key={s.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            {/* numero de classement */}
            <span className="font-bold text-lg text-[#0F3D2E] w-5 shrink-0" aria-hidden="true">
              {rang + 1}
            </span>

            {/* vignette */}
            <div className="w-20 h-20 shrink-0 overflow-hidden rounded-xl">
              <ProductImage id={s.id} name={s.name} color={s.color} />
            </div>

            {/* infos */}
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <Link href={`/produit/${s.id}`} className="font-bold leading-snug text-[#1C2420] hover:underline">
                {s.name}
              </Link>
              {/* raison de pourquoi ce produit */}
              <p className="text-sm text-[#3E4842]">
                <span className="font-semibold">Pourquoi : </span>
                {s.reason}
              </p>
              <span className="font-bold text-[#0F3D2E]">
                <Price value={s.price_bells} />
              </span>
            </div>

            {/* actions */}
            <div className="flex flex-col gap-1 items-end justify-center shrink-0 w-36">
              <AddToCartButton productId={s.id} stock={s.stock} />
              <button
                type="button"
                onClick={() => rejeter(s.id)}
                aria-label={`Ne plus proposer ${s.name}`}
                className="text-sm text-[#5B655F] underline py-1 hover:text-[#1C2420]"
              >
                Ne plus proposer
              </button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// deux colonnes cote a cote
export default function TrendingUsuals() {
  const [habituels, setHabituels] = useState<Suggestion[]>([]);
  const [populaires, setPopulaires] = useState<Suggestion[]>([]);

  useEffect(() => {
    fetch(`/api/ia/trend_usual`)
      .then((res) => res.json())
      .then(async (data) => {
        setHabituels(await completer(data.usuals));
        setPopulaires(await completer(data.popular));
      })
      .catch(() => {
        setHabituels([]);
        setPopulaires([]);
      });
  }, []);

  if (habituels.length === 0 && populaires.length === 0) return null;

  // si pas d'habitude pour X ou Y raison alors truc de lile prennent la place
  const deuxColonnes = habituels.length > 0 && populaires.length > 0;

  return (
    <div className={`grid gap-6 ${deuxColonnes ? "lg:grid-cols-2" : ""}`}>
      <Colonne
        id="habituels-titre"
        title="Vos produits habituels"
        sousTitre="Ce que vous achetez le plus souvent"
        produits={habituels}
      />
      <Colonne
        id="populaires-titre"
        title="Populaire sur l'île"
        sousTitre="Les produits achetés par le plus de villageois"
        produits={populaires}
      />
    </div>
  );
}