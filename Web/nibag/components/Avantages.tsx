const AVANTAGES = [
  ["Drive gratuit", "Commande prête en 2 h, retrait sans descendre de voiture."],
  ["Livraison à domicile", "Offerte dès 50 €, sinon 4,90 €."],
  ["Produits frais garantis", "Un produit abîmé ? Contacter Gabin, remboursé sans discussion."],
];

export default function Avantages() {
  return (
    <section className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
      {AVANTAGES.map(([titre, texte]) => (
        <div key={titre} className="bg-white border border-[#E4E4DC] rounded-2xl p-5 flex flex-col gap-1.5">
          <span className="font-bold">{titre}</span>
          <span className="text-sm text-[#5B655F]">{texte}</span>
        </div>
      ))}
    </section>
  );
}
