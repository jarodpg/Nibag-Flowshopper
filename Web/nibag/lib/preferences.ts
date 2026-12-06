export const DIETS = [
  ["vegetarian", "Végétarien"],
  ["vegan", "Vegan"],
  ["gluten_free", "Sans gluten"],
];

export const ALLERGENS = [
  ["gluten", "Gluten"],
  ["milk", "Lait"],
  ["eggs", "Œufs"],
  ["nuts", "Fruits à coque"],
  ["peanuts", "Arachides"],
  ["soy", "Soja"],
  ["fish", "Poisson"],
  ["crustaceans", "Crustacés"],
  ["molluscs", "Mollusques"],
  ["sesame", "Sésame"],
  ["celery", "Céleri"],
  ["mustard", "Moutarde"],
  ["sulphites", "Sulfites"],
];

export const CATEGORIES = [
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

const allowed = (list: string[][]) => new Set(list.map(([value]) => value));
const LISTS = { diets: allowed(DIETS), allergens: allowed(ALLERGENS), categories: allowed(CATEGORIES) };

export type Preferences = { diets: string[]; allergens: string[]; categories: string[] };

export function parsePreferences(body: unknown): Preferences | null {
  const result: Preferences = { diets: [], allergens: [], categories: [] };
  for (const key of Object.keys(LISTS) as (keyof Preferences)[]) {
    const values = (body as Record<string, unknown> | null)?.[key];
    if (!Array.isArray(values) || !values.every((v) => typeof v === "string" && LISTS[key].has(v))) return null;
    result[key] = [...new Set(values as string[])];
  }
  return result;
}

export const split = (value: string | null) => (value ? value.split("|") : []);
