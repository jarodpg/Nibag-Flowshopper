type Props = {
  page: number;
  pages: number;
  onChange: (page: number) => void;
};

export default function Pagination({ page, pages, onChange }: Props) {
  if (pages <= 1) return null;

  return (
    <div className="flex items-center justify-center gap-4 mt-6">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className="rounded-full border-[1.5px] border-[#0F3D2E] bg-white text-[#0F3D2E] font-semibold px-5 min-h-11 disabled:opacity-30"
      >
        ← Précédent
      </button>
      <span className="font-medium">Page {page} / {pages}</span>
      <button
        onClick={() => onChange(page + 1)}
        disabled={page === pages}
        className="rounded-full bg-[#0F3D2E] text-white font-semibold px-5 min-h-11 disabled:opacity-30"
      >
        Suivant →
      </button>
    </div>
  );
}
