"use client";
import Image from "next/image";
import { useState } from "react";
import { colorOf, titleFont } from "@/lib/categoryColors";

type Props = {
  categories: string[];
  onCategory: (category: string) => void;
};

// "Personal Care" -> "personal-care" : nom de l'image dans public/categories/
const slug = (category: string) => category.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default function CategoryGrid({ categories, onCategory }: Props) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className={`${titleFont} text-[28px]`}>Nos rayons</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3.5">
        {categories.map((c) => (
          <CategoryTile key={c} category={c} color={colorOf(c, categories)} onClick={() => onCategory(c)} />
        ))}
      </div>
    </section>
  );
}

type TileProps = {
  category: string;
  color: string[]; // [fond, texte]
  onClick: () => void;
};

// Tuile d'un rayon : image de la catégorie, ou ses 2 premières lettres si l'image n'existe pas
function CategoryTile({ category, color, onClick }: TileProps) {
  const [missing, setMissing] = useState(false);
  const [bg, fg] = color;

  return (
    <button
      onClick={onClick}
      style={{ background: bg, color: fg }}
      className="rounded-2xl p-3 flex flex-col gap-2 text-left font-bold hover:brightness-95"
    >
      {missing ? (
        <span className={`${titleFont} text-[34px] opacity-90 p-1.5`}>{category.slice(0, 2)}</span>
      ) : (
        <div className="relative aspect-square overflow-hidden rounded-xl">
          <Image
            src={`/categories/${slug(category)}.webp`}
            alt=""
            fill
            sizes="200px"
            className="object-cover"
            onError={() => setMissing(true)}
          />
        </div>
      )}
      <span className="px-1.5">{category}</span>
    </button>
  );
}
