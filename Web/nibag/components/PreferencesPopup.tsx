"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { ConsentFields, PreferenceFields, readForm, saveConsents, savePreferences } from "@/components/PrivacyFields";

export default function PreferencesPopup({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { consents, preferences } = readForm(event.currentTarget);
    await Promise.all([saveConsents(consents), savePreferences(preferences)]);
    onClose();
  }

  async function refuseAll() {
    await saveConsents({ personalization: false, analytics: false });
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="first-visit-title"
      onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-8 text-[#1C2420] backdrop:bg-black/50"
    >
      <form onSubmit={save}>
        <h2 id="first-visit-title" className="font-[family-name:var(--font-bricolage)] font-extrabold text-3xl text-[#0F3D2E] mb-2">
          Bienvenue sur nibag
        </h2>
        <p className="text-[#3F4A44] mb-6">
          Rien n&apos;est coché : vous choisissez ce que vous partagez. Plus de détails dans la{" "}
          <Link href="/confidentialite" className="underline text-[#0F3D2E] font-medium">
            politique de confidentialité
          </Link>
          .
        </p>

        <ConsentFields />
        <h3 className="font-semibold text-lg text-[#0F3D2E] mb-1">Vos préférences (facultatif)</h3>
        <p className="text-sm text-[#3F4A44] mb-4">Seul ce que vous cochez est utilisé, nous ne devinons rien.</p>
        <PreferenceFields />

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={refuseAll}
            className="flex-1 py-3.5 min-h-11 rounded-full border-[1.5px] border-[#0F3D2E] text-[#0F3D2E] font-semibold cursor-pointer"
          >
            Continuer sans rien partager
          </button>
          <button type="submit" className="flex-1 py-3.5 min-h-11 rounded-full bg-[#0F3D2E] text-white font-semibold cursor-pointer">
            Enregistrer mes choix
          </button>
        </div>
      </form>
    </dialog>
  );
}
