"use client";
import Image from "next/image";
import { useState } from "react";
import { titleFont } from "@/lib/categoryColors";

type Props = {
  id: string;
  name: string;
  color: string[]; // [fond, texte] de la catégorie, pour la vignette de secours
  big?: boolean; // true sur la fiche produit
  decorative?: boolean;
};

// Image du produit : public/products/<id>.webp (ex. FS-0001.webp).
// Si elle n'existe pas, on affiche une vignette colorée avec l'initiale.
export default function ProductImage({ id, name, color, big, decorative }: Props) {
  const [missing, setMissing] = useState(false);
  const rounded = big ? "rounded-3xl" : "rounded-xl";
  // les images font 400 px : on ne les affiche pas plus grand pour qu'elles ne soient pas pixelisées
  const size = big ? "max-w-[400px]" : "";

  if (!missing) {
    return (
      <div className={`relative aspect-square overflow-hidden w-full ${size} ${rounded}`}>
        <Image
          src={`/products/${id}.webp`}
          alt={decorative ? "" : name}
          fill
          sizes={big ? "400px" : "230px"}
          className="object-cover"
          onError={() => setMissing(true)}
        />
      </div>
    );
  }

  const [bg, fg] = color;
  return (
    <div
      style={{ background: bg, color: fg }}
      className={`${titleFont} aspect-square w-full ${size} ${rounded} flex items-center justify-center ${big ? "text-[140px]" : "text-5xl"}`}
    >
      {name.charAt(0)}
    </div>
  );
}
