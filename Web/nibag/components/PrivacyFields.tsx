import { ALLERGENS, CATEGORIES, DIETS, type Preferences } from "@/lib/preferences";

const CHIP =
  "px-4 py-2 min-h-11 inline-flex items-center rounded-full border border-[#5B655F] text-sm font-medium text-[#0F3D2E] cursor-pointer has-checked:bg-[#0F3D2E] has-checked:border-[#0F3D2E] has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0F3D2E]";

function Group({ title, name, list, checked }: { title: string; name: string; list: string[][]; checked: string[] }) {
  return (
    <fieldset className="mb-6">
      <legend className="text-sm font-semibold text-[#0F3D2E] mb-3">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {list.map(([value, label]) => (
          <label key={value} className={CHIP}>
            <input type="checkbox" name={name} value={value} defaultChecked={checked.includes(value)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PreferenceFields({ initial }: { initial?: Preferences }) {
  return (
    <>
      <Group title="Régime alimentaire" name="diets" list={DIETS} checked={initial?.diets ?? []} />
      <Group title="Allergènes" name="allergens" list={ALLERGENS} checked={initial?.allergens ?? []} />
      <Group title="Rayons préférés" name="categories" list={CATEGORIES} checked={initial?.categories ?? []} />
    </>
  );
}

const CONSENTS = [
  {
    name: "personalization",
    title: "Suggestions personnalisées",
    text: "Nous utilisons ce que vous consultez, ajoutez au panier ou écartez pour vous proposer des produits adaptés. Sans ce choix, vous voyez seulement les produits populaires de l'île.",
  },
  {
    name: "analytics",
    title: "Statistiques d'utilisation",
    text: "Nous mesurons quelles fonctionnalités du site sont utilisées, pour l'améliorer. Rien n'est utilisé pour vous recommander des produits.",
  },
];

export function ConsentFields({ initial }: { initial?: { personalization: boolean; analytics: boolean } | null }) {
  return (
    <fieldset className="mb-6 flex flex-col gap-3">
      <legend className="text-sm font-semibold text-[#0F3D2E] mb-3">Vos choix (modifiables à tout moment dans « Mes données »)</legend>
      {CONSENTS.map((c) => (
        <label key={c.name} className="flex items-start gap-3 rounded-2xl border border-[#5B655F] p-4 cursor-pointer">
          <input
            type="checkbox"
            name={c.name}
            aria-labelledby={`${c.name}-title`}
            aria-describedby={`${c.name}-text`}
            defaultChecked={initial?.[c.name as "personalization" | "analytics"] ?? false}
            className="mt-1 w-5 h-5 shrink-0 accent-[#0F3D2E]"
          />
          <span>
            <span id={`${c.name}-title`} className="block font-semibold text-[#0F3D2E]">{c.title}</span>
            <span id={`${c.name}-text`} className="block text-sm text-[#3F4A44]">{c.text}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

export function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  return {
    consents: { personalization: data.has("personalization"), analytics: data.has("analytics") },
    preferences: {
      diets: data.getAll("diets").map(String),
      allergens: data.getAll("allergens").map(String),
      categories: data.getAll("categories").map(String),
    },
  };
}

export async function saveConsents(consents: { personalization: boolean; analytics: boolean }) {
  return fetch("/api/me/consents", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(consents),
  });
}

export async function savePreferences(preferences: Preferences) {
  return fetch("/api/auth/preferences", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(preferences),
  });
}
