"use client";

// les choix possibles : [valeur dans la db, texte affiché]
const DIETS = [
  ["vegetarian", "Végétarien"],
  ["vegan", "Vegan"],
  ["gluten_free", "Sans gluten"],
];
const ALLERGENS = [
  ["gluten", "Gluten"],
  ["milk", "Lait"],
  ["eggs", "Œufs"],
  ["nuts", "Fruits à coque"],
  ["peanuts", "Arachides"],
  ["soy", "Soja"],
  ["fish", "Poisson"],
  ["crustaceans", "Crustacés"],
  ["sesame", "Sésame"],
];
const CATEGORIES = [
  ["Fruits & Vegetables", "Fruits & légumes"],
  ["Meat & Fish", "Viande & poisson"],
  ["Dairy & Eggs", "Produits laitiers & œufs"],
  ["Bakery", "Boulangerie"],
  ["Pantry", "Épicerie"],
  ["Frozen", "Surgelés"],
  ["Snacks & Sweets", "Snacks & sucreries"],
  ["Juices & Smoothies", "Jus & smoothies"],
  ["Water & Soft Drinks", "Eaux & sodas"],
];

// affiche un titre et ses cases à cocher
// name = le nom de la liste quand on lit le formulaire (diets, allergens ou categories)
function group(title: string, name: string, list: string[][]) {
  return (
    <div className="mb-6">
      <p className="text-sm font-semibold text-[#0F3D2E] mb-3">{title}</p>
      <div className="flex flex-wrap gap-2">
        {list.map(([value, label]) => (
          // la case est cachée, c'est le label qui fait le bouton (vert quand la case est cochée)
          <label
            key={value}
            className="px-4 py-2 rounded-full border border-gray-300 text-sm font-medium text-[#0F3D2E] cursor-pointer has-checked:bg-[#0F3D2E] has-checked:text-white"
          >
            <input type="checkbox" name={name} value={value} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}

// onClose est appelé quand l'utilisateur a fini
export default function PreferencesPopup({ onClose }: { onClose: () => void }) {
  // bouton enregistrer : on lit les cases cochées et on les envoie à l'api
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    await fetch("/api/auth/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        diets: form.getAll("diets"),
        allergens: form.getAll("allergens"),
        categories: form.getAll("categories"),
      }),
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={save} className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-8">
        <h2 className="font-[family-name:var(--font-bricolage)] font-extrabold text-3xl text-[#0F3D2E] mb-6">
          Vos préférences
        </h2>

        {group("Régime alimentaire", "diets", DIETS)}
        {group("Allergènes", "allergens", ALLERGENS)}
        {group("Rayons préférés", "categories", CATEGORIES)}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3.5 rounded-full border border-gray-300 text-[#0F3D2E] font-semibold cursor-pointer"
          >
            Passer
          </button>
          <button type="submit" className="flex-1 py-3.5 rounded-full bg-[#0F3D2E] text-white font-semibold cursor-pointer">
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
}
