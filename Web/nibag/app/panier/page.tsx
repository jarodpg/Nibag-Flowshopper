"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FaMinus, FaPlus, FaTrash } from "react-icons/fa";
import Header from "@/components/Header";
import ProductImage from "@/components/ProductImage";
import Price from "@/components/Price";
import { useCart } from "@/components/CartContext";
import { titleFont } from "@/lib/categoryColors";

// couleur de la vignette si l'image du produit n'existe pas
const IMAGE_COLOR = ["#F1F2EC", "#0F3D2E"];

// page du panier
export default function PanierPage() {
  const { cart, setQty, remove } = useCart();
  // les rayons, pour le menu du Header
  const [categories, setCategories] = useState<string[]>([]);
  // message d'erreur 
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  // au chargement on récupère les rayons pour le Header
  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then(setCategories);
  }, []);

  // bouton on enlève 1, et si on était à 1 on supprime l'article
  async function decrease(productId: string, quantity: number) {
    let result;
    if (quantity > 1) {
      result = await setQty(productId, quantity - 1);
    } else {
      result = await remove(productId);
    }
    setError(result || "");
  }

  // bouton add on ajoute 1
  async function increase(productId: string, quantity: number) {
    const result = await setQty(productId, quantity + 1);
    setError(result || "");
  }

  // bouton supprimer
  async function deleteItem(productId: string) {
    const result = await remove(productId);
    setError(result || "");
  }

  async function pay() {
    setPaying(true);
    setError("");
    const res = await fetch("/api/checkout", { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      window.location.assign(data.url);
      return;
    }
    setError(data.error);
    setPaying(false);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#1C2420]">
      <Header categories={categories} activeCategory="" />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 pt-7 pb-16 flex flex-col gap-6">
        <h1 className={`${titleFont} text-[40px] leading-tight`}>Mon panier</h1>

        {/* message d'erreur */}
        {error && (
          <div className="bg-[#F9E1E1] text-[#861B28] rounded-2xl p-4 font-semibold">{error}</div>
        )}

        {/* panier vide */}
        {cart.items.length === 0 && (
          <div className="bg-white border border-[#E4E4DC] rounded-2xl p-8 flex flex-col items-start gap-4">
            <p className="text-lg">Votre panier est vide.</p>
            <Link href="/?q=" className="rounded-full bg-[#0F3D2E] hover:bg-[#145A43] text-white font-semibold px-5 py-2.5">
              Voir les produits
            </Link>
          </div>
        )}

        {/* panier avec des articles */}
        {cart.items.length > 0 && (
          <div className="grid md:grid-cols-[1fr_320px] gap-6 items-start">
            {/* liste des articles */}
            <ul className="flex flex-col gap-3">
              {cart.items.map((item) => (
                <li key={item.id} className="bg-white border border-[#E4E4DC] rounded-2xl p-3 flex items-center gap-4 flex-wrap">
                  {/* image */}
                  <Link href={`/produit/${item.id}`} className="w-20 shrink-0" aria-hidden tabIndex={-1}>
                    <ProductImage id={item.id} name={item.name} color={IMAGE_COLOR} decorative />
                  </Link>

                  {/* nom, marque, prix */}
                  <div className="flex-1 min-w-40 flex flex-col gap-1">
                    <Link href={`/produit/${item.id}`} className="font-semibold hover:underline">{item.name}</Link>
                    {item.brand && <span className="text-sm text-[#5B655F]">{item.brand}</span>}
                    <span className="text-sm"><Price value={item.price} /> l&apos;unité</span>
                  </div>

                  {/* boutons - quantité + */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => decrease(item.id, item.quantity)}
                      aria-label={`Enlever un ${item.name}`}
                      className="rounded-full border border-[#5B655F] min-h-11 min-w-11 flex items-center justify-center hover:border-[#0F3D2E]"
                    >
                      <FaMinus aria-hidden />
                    </button>
                    <span className="font-bold min-w-6 text-center" role="status">
                      <span className="sr-only">Quantité : </span>{item.quantity}
                    </span>
                    <button
                      onClick={() => increase(item.id, item.quantity)}
                      disabled={item.quantity >= item.stock}
                      aria-label={`Ajouter un ${item.name}`}
                      className="rounded-full border border-[#5B655F] min-h-11 min-w-11 flex items-center justify-center hover:border-[#0F3D2E] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <FaPlus aria-hidden />
                    </button>
                  </div>

                  {/* prix total de la ligne */}
                  <span className="font-bold text-lg text-[#0F3D2E] min-w-20 text-right">
                    <Price value={item.price * item.quantity} />
                  </span>

                  {/* supprimer */}
                  <button
                    onClick={() => deleteItem(item.id)}
                    aria-label={`Supprimer ${item.name} du panier`}
                    className="rounded-full text-[#861B28] min-h-11 min-w-11 flex items-center justify-center hover:bg-[#F9E1E1]"
                  >
                    <FaTrash aria-hidden />
                  </button>
                </li>
              ))}
            </ul>

            {/* récapitulatif + paiement */}
            <aside className="bg-white border border-[#E4E4DC] rounded-2xl p-5 flex flex-col gap-4">
              <h2 className="font-bold text-lg">Récapitulatif</h2>
              <div className="flex justify-between">
                <span>Articles</span>
                <span className="font-semibold">{cart.count}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-[#0F3D2E]">
                <span>Total</span>
                <Price value={cart.total} />
              </div>
              <button
                onClick={pay}
                disabled={paying}
                className="rounded-full bg-[#0F3D2E] hover:bg-[#145A43] text-white font-semibold text-[15px] min-h-11 disabled:opacity-60 disabled:cursor-wait"
              >
                {paying ? "Redirection vers le paiement…" : "Payer"}
              </button>
              <span className="text-xs text-[#5B655F] text-center">Paiement sécurisé par Stripe (mode test)</span>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
