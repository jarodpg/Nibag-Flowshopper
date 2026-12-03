// Couleurs des rayons, reprises de la maquette : [fond, texte]
const COLORS = [
  ["#E3F0D5", "#2B571C"],
  ["#E4EEF9", "#1D4B86"],
  ["#F5E6D0", "#6E4210"],
  ["#F5E0D6", "#83361A"],
  ["#DCF0EE", "#125853"],
  ["#F9E1E1", "#861B28"],
  ["#E9E5F5", "#463789"],
];

// Couleur d'une catégorie selon sa position dans la liste des catégories
export function colorOf(category: string, categories: string[]) {
  const index = Math.max(0, categories.indexOf(category));
  return COLORS[index % COLORS.length];
}

// Police des titres (Bricolage)
export const titleFont = "font-[family-name:var(--font-bricolage)] font-extrabold";
