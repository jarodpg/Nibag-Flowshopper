import { colorOf, titleFont } from "@/lib/categoryColors";

type Props = {
  categories: string[];
  onCategory: (category: string) => void;
};

export default function CategoryGrid({ categories, onCategory }: Props) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className={`${titleFont} text-[28px]`}>Nos rayons</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3.5">
        {categories.map((c) => {
          const [bg, fg] = colorOf(c, categories);
          return (
            <button
              key={c}
              onClick={() => onCategory(c)}
              style={{ background: bg, color: fg }}
              className="rounded-2xl p-[18px] min-h-30 flex flex-col justify-between text-left font-bold hover:brightness-95"
            >
              <span className={`${titleFont} text-[34px] opacity-90`}>{c.slice(0, 2)}</span>
              <span>{c}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
