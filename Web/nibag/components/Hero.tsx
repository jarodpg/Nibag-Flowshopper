import { titleFont } from "@/lib/categoryColors";

type Props = {
  firstCategory?: string;
  onAllProducts: () => void;
  onCategory: (category: string) => void;
};

export default function Hero({ firstCategory, onAllProducts, onCategory }: Props) {
  return (
    <section className="bg-[#0F3D2E] text-white rounded-3xl p-12 min-h-80 flex flex-col justify-center gap-4">
      <span className="self-start bg-[#F28C28] text-[#1B1B1B] font-bold text-[13px] px-3 py-1.5 rounded-full">Cette semaine</span>
      <h1 className={`${titleFont} text-5xl leading-none tracking-tight`}>
        Vos courses,
        <br />
        tout est dans le sac.
      </h1>
      <p className="text-lg text-[#D6E4DB] max-w-lg">
        Commandez avant 20 h, récupérez demain au drive ou faites-vous livrer à domicile.
      </p>
      <div className="flex gap-3 flex-wrap">
        <button onClick={onAllProducts} className="rounded-full bg-[#F28C28] text-[#1B1B1B] font-bold px-6 min-h-12">
          Voir tous les produits
        </button>
        {firstCategory && (
          <button onClick={() => onCategory(firstCategory)} aria-label={`Voir le rayon ${firstCategory}`} className="rounded-full border-[1.5px] border-white font-semibold px-6 min-h-12">
            {firstCategory}
          </button>
        )}
      </div>
    </section>
  );
}
