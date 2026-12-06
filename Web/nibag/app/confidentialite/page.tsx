"use client";

import Image from "next/image";
import Link from "next/link";
import { FaArrowLeft, FaRobot, FaLock, FaUserCheck } from "react-icons/fa";

export default function ConfidentialitePage() {
  return (
    <div className="min-h-screen bg-[#F7F7F2] text-[#0F3D2E]">
      {/* En-tête */}
      <header className="bg-[#0F3D2E] text-white py-6 px-8">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/NibagLogoBlanc.png"
              alt="Logo NIBAG"
              width={40}
              height={40}
              className="rounded-xl"
            />
            <span className="font-[family-name:var(--font-bricolage)] font-extrabold text-2xl tracking-tight">
              nibag
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:underline min-h-11"
          >
            <FaArrowLeft aria-hidden />
            Retour à la boutique
          </Link>
        </div>
      </header>

      {/* Contenu principal */}
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xs border border-gray-200/70">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF4E8] text-[#0F3D2E] text-xs font-semibold mb-4">
            <div className="text-[#F28C28]" />
            Politique de confidentialité & RGPD
          </div>

          <h1 className="font-[family-name:var(--font-bricolage)] font-extrabold text-3xl md:text-4xl text-[#0F3D2E] mb-4">
            Protection de vos données personnelles
          </h1>
          <p className="text-base text-gray-600 leading-relaxed mb-8">
            Chez <strong>NIBAG</strong>, la transparence et le respect de votre vie privée sont au cœur de notre magasin en ligne. En créant un compte et en acceptant cette politique, vous consentez de manière libre et éclairée au traitement de vos données selon les modalités ci-dessous.
          </p>

          <div className="space-y-8">
            {/* Section 1 */}
            <section className="p-6 rounded-2xl bg-[#F7F7F2]">
              <div className="flex items-center gap-3 mb-3">
                <FaRobot aria-hidden className="text-[#F28C28] text-xl shrink-0" />
                <h2 className="font-[family-name:var(--font-bricolage)] font-extrabold text-xl">
                  1. Utilisation dans nos modèles de recommandation
                </h2>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">
                En acceptant cette politique, vous autorisez NIBAG à collecter et analyser vos données d&apos;achat et de navigation afin d&apos;alimenter nos algorithmes de recommandation personnalisée :
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
                <li><strong>Vos produits habituels :</strong> retrouver rapidement les articles que vous achetez régulièrement.</li>
                <li><strong>Alternatives et produits similaires :</strong> vous proposer un équivalent en cas de rupture de stock ou d&apos;allergène déclaré.</li>
                <li><strong>Suggestions personnalisées :</strong> découvrir des produits adaptés à vos préférences déclarées (régimes, allergies, catégories favorites).</li>
              </ul>
            </section>

            {/* Section 2 */}
            <section>
              <h2 className="font-[family-name:var(--font-bricolage)] font-extrabold text-xl mb-3">
                2. Données collectées et analyse d&apos;usage
              </h2>
              <p className="text-sm text-gray-700 leading-relaxed mb-3">
                Nous collectons uniquement les données strictement nécessaires au fonctionnement du magasin et à l&apos;amélioration de votre expérience :
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
                <li><strong>Données de compte et de commande :</strong> nom, prénom, adresse e-mail, panier et historique d&apos;achats (base légale : exécution du contrat).</li>
                <li><strong>Préférences déclarées :</strong> allergies, régimes alimentaires et rayons préférés que vous renseignez explicitement.</li>
                <li><strong>Événements de navigation et statistiques :</strong> produits consultés, clics, ajouts au panier ou refus de suggestions, utilisés pour entraîner les recommandations et mesurer l&apos;ergonomie du site (base légale : votre consentement).</li>
              </ul>
            </section>

            {/* Section 3 */}
            <section className="p-6 rounded-2xl bg-[#FFF4E8]/70 border border-[#F28C28]/20">
              <div className="flex items-center gap-3 mb-3">
                <FaLock aria-hidden className="text-[#F28C28] text-xl shrink-0" />
                <h2 className="font-[family-name:var(--font-bricolage)] font-extrabold text-xl">
                  3. Traitement 100 % local et aucune déduction médicale
                </h2>
              </div>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
                <li><strong>Souveraineté locale :</strong> tous nos modèles d&apos;intelligence artificielle tournent exclusivement en local. Vos données ne sont jamais revendues ni envoyées à des services d&apos;IA externes.</li>
                <li><strong>Respect strict de vos choix :</strong> nos algorithmes ne déduisent jamais un état de santé ou un handicap à partir de vos achats. Seuls les allergènes et régimes que vous déclarez explicitement sont pris en compte.</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section>
              <div className="flex items-center gap-3 mb-3">
                <FaUserCheck aria-hidden className="text-[#F28C28] text-xl shrink-0" />
                <h2 className="font-[family-name:var(--font-bricolage)] font-extrabold text-xl">
                  4. Vos droits (Accès, Retrait et Suppression)
                </h2>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">
                Conformément au RGPD, vous pouvez à tout moment consulter l&apos;ensemble de vos données, retirer votre consentement au suivi ou demander l&apos;effacement complet de votre profil (y compris l&apos;historique utilisé par le système de recommandation) directement depuis votre espace{" "}
                <Link href="/mes-donnees" className="underline font-semibold text-[#0F3D2E]">« Mes données »</Link>. En cas de refus de la personnalisation, vous continuez d&apos;accéder normalement à tout le catalogue ainsi qu&apos;aux produits populaires non personnalisés.
              </p>
            </section>
          </div>

          {/* Bouton de retour */}
          <div className="mt-10 pt-6 border-t border-gray-200 flex justify-end">
            <Link
              href="/"
              className="px-8 py-3.5 bg-[#0F3D2E] hover:bg-[#0F3D2E]/90 text-white font-semibold text-sm rounded-full transition"
            >
              J&apos;ai compris, retour à la boutique
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}