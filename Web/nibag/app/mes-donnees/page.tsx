"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import { useCart } from "@/components/CartContext";
import { ConsentFields, PreferenceFields, readForm, saveConsents, savePreferences } from "@/components/PrivacyFields";
import { split } from "@/lib/preferences";
import { titleFont } from "@/lib/categoryColors";

type MyData = {
  account: {
    user_id: string;
    email: string | null;
    first_name: string | null;
    last_name: string | null;
    declared_diets: string | null;
    declared_allergens: string | null;
    favorite_categories: string | null;
  };
  consents: { personalization: boolean; analytics: boolean } | null;
  counts: { cart: number; orders: number; events: number };
};

const CARD = "bg-white border border-[#E4E4DC] rounded-2xl p-6 flex flex-col gap-4";
const BUTTON = "self-start rounded-full bg-[#0F3D2E] hover:bg-[#145A43] text-white font-semibold px-6 min-h-11";

function AccountCard({ data }: { data: MyData }) {
  const { account, counts } = data;
  const name = [account.first_name, account.last_name].filter(Boolean).join(" ") || "Non renseigné";
  return (
    <section className={CARD} aria-labelledby="compte">
      <h2 id="compte" className="font-bold text-xl text-[#0F3D2E]">Mon compte</h2>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2">
        <dt className="font-semibold">Identifiant</dt><dd>{account.user_id}</dd>
        <dt className="font-semibold">Nom</dt><dd>{name}</dd>
        <dt className="font-semibold">Email</dt><dd>{account.email ?? "Non renseigné"}</dd>
        <dt className="font-semibold">Articles dans le panier</dt><dd>{counts.cart}</dd>
        <dt className="font-semibold">Commandes</dt><dd>{counts.orders}</dd>
        <dt className="font-semibold">Événements enregistrés</dt><dd>{counts.events}</dd>
      </dl>
      <a href="/api/me/export" download className={`${BUTTON} inline-flex items-center`}>
        Télécharger toutes mes données
      </a>
    </section>
  );
}

function DeleteCard({ onDelete }: { onDelete: () => void }) {
  return (
    <section className={CARD} aria-labelledby="suppression">
      <h2 id="suppression" className="font-bold text-xl text-[#861B28]">Supprimer mon compte</h2>
      <p>
        Votre compte, vos préférences, vos consentements, votre panier et vos événements sont effacés, ici et dans le
        système de recommandation. Vos commandes passées sont conservées sous votre seul identifiant, sans nom ni email, pour la comptabilité.{" "}
        <Link href="/confidentialite" className="underline text-[#0F3D2E] font-medium">En savoir plus</Link>.
      </p>
      <button type="button" onClick={onDelete} className="self-start rounded-full bg-[#861B28] hover:bg-[#6E1520] text-white font-semibold px-6 min-h-11">
        Supprimer mon compte
      </button>
    </section>
  );
}

export default function MesDonneesPage() {
  const router = useRouter();
  const { refresh } = useCart();
  const [data, setData] = useState<MyData | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/me").then(async (res) => {
      if (res.status === 401) router.push("/login");
      else if (res.ok) setData(await res.json());
    });
  }, [router]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { consents, preferences } = readForm(event.currentTarget);
    const [c, p] = await Promise.all([saveConsents(consents), savePreferences(preferences)]);
    if (!c.ok || !p.ok) return setMessage("L'enregistrement a échoué, réessayez.");
    const { recoErased } = await c.json();
    setMessage(
      recoErased === false
        ? "Vos choix sont enregistrés. Le système de recommandation n'a pas pu être prévenu : réessayez plus tard."
        : "Vos choix sont enregistrés."
    );
  }

  async function erase() {
    if (!window.confirm("Supprimer définitivement votre compte et toutes vos données ? Cette action est irréversible.")) return;
    const res = await fetch("/api/me", { method: "DELETE" });
    if (res.ok) {
      refresh();
      router.replace("/");
    }
    else setMessage((await res.json()).error);
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F7F7F2]">
        <Header categories={[]} activeCategory="" />
        <p className="max-w-[880px] mx-auto px-6 pt-7" role="status">Chargement de vos données…</p>
      </div>
    );
  }

  const { account, consents } = data;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#1C2420]">
      <Header categories={[]} activeCategory="" />
      <main className="flex-1 w-full max-w-[880px] mx-auto px-6 pt-7 pb-16 flex flex-col gap-6">
        <h1 className={`${titleFont} text-[40px] leading-tight`}>Mes données</h1>
        <div role="status" aria-live="polite">
          {message && <p className="bg-[#E3F0D5] text-[#2B571C] rounded-2xl p-4 font-semibold">{message}</p>}
        </div>

        <AccountCard data={data} />

        <form onSubmit={save} className={CARD} aria-labelledby="choix">
          <h2 id="choix" className="font-bold text-xl text-[#0F3D2E]">Mes choix</h2>
          <ConsentFields initial={consents} />
          <PreferenceFields
            initial={{
              diets: split(account.declared_diets),
              allergens: split(account.declared_allergens),
              categories: split(account.favorite_categories),
            }}
          />
          <p className="text-sm text-[#3F4A44]">
            Retirer un consentement efface aussi les événements correspondants, chez nous et dans le système de recommandation.
          </p>
          <button type="submit" className={BUTTON}>Enregistrer mes choix</button>
        </form>

        <DeleteCard onDelete={erase} />
      </main>
    </div>
  );
}
