"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { useCart } from "@/components/CartContext";
import { titleFont } from "@/lib/categoryColors";

export default function OrderStatus({ id }: { id: string }) {
  const { refresh } = useCart();
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const res = await fetch(`/api/orders/${id}`);
      if (res.ok && (await res.json()).confirmed) {
        setConfirmed(true);
        refresh();
      } else {
        timer = setTimeout(poll, 2000);
      }
    }
    poll();
    return () => clearTimeout(timer);
  }, [id, refresh]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#1C2420]">
      <Header categories={[]} activeCategory="" />
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 pt-7 pb-16 flex flex-col gap-6">
        <h1 className={`${titleFont} text-[40px] leading-tight`}>Ma commande</h1>
        <div role="status" aria-live="polite">
          {confirmed ? (
            <p className="rounded-2xl p-5 font-semibold bg-[#E3F0D5] text-[#2B571C]">Merci ! Votre commande est confirmée.</p>
          ) : (
            <p className="rounded-2xl p-5 font-semibold bg-white border border-[#E4E4DC]">
              Paiement reçu, confirmation en cours...
            </p>
          )}
        </div>
        <Link href="/" className="self-start rounded-full bg-[#0F3D2E] hover:bg-[#145A43] text-white font-semibold px-5 py-2.5">
          Retour à la boutique
        </Link>
      </main>
    </div>
  );
}
