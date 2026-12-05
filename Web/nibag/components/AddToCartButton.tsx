"use client";
import { useState } from "react";
import { FaShoppingCart } from "react-icons/fa";
import { useCart } from "./CartContext";

type Props = {
  productId: string;
  stock?: number | string; // si 0 -> bouton gris rupture stock
};

export default function AddToCartButton({ productId, stock }: Props) {
  const { add } = useCart();
  // message affiché sous le bouton ajt ou erreur 
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  
  const outOfStock = stock != null && Number(stock) === 0;

  async function handleClick() {
    setLoading(true);
    // add renvoie null si ok, sinon le message d'erreur
    const error = await add(productId);
    setLoading(false);

    if (error) {
      setMessage(error);
    } else {
      setMessage("Ajouté au panier");
    }
    // on efface le message après 2 secondes
    setTimeout(() => setMessage(""), 2000);
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        onClick={handleClick}
        disabled={loading || outOfStock}
        className="flex items-center justify-center gap-2 rounded-full bg-[#0F3D2E] hover:bg-[#145A43] text-white font-semibold text-[15px] px-5 min-h-11 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <FaShoppingCart />
        {outOfStock ? "Rupture de stock" : "Ajouter au panier"}
      </button>
      {message && <span className="text-sm font-semibold text-center">{message}</span>}
    </div>
  );
}
