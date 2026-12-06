export const RECO_FEATURES = ["trending", "usual", "buy_again", "similar", "replace", "for_you", "cold_start", "search"];
export const STORE_FEATURES = ["search", "category", "product_page", "cart", "reorder", "checkout", "preferences", "my_data"];

const RECO_TYPES = ["reco_shown", "reco_clicked", "reco_added", "reco_dismissed"];
const BEHAVIOR_TYPES = ["product_viewed", "added_to_cart", "search"];
const ANALYTICS_TYPES = ["feature_used"];

export const TYPES_BY_CONSENT = {
  personalization: [...RECO_TYPES, ...BEHAVIOR_TYPES],
  analytics: ANALYTICS_TYPES,
};

export type IncomingEvent = { type?: unknown; feature?: unknown; product_id?: unknown };
export type Consent = { personalization: boolean; analytics: boolean };

export function requiredConsent(type: unknown): keyof Consent | null {
  if (typeof type !== "string") return null;
  if (RECO_TYPES.includes(type) || BEHAVIOR_TYPES.includes(type)) return "personalization";
  if (ANALYTICS_TYPES.includes(type)) return "analytics";
  return null;
}

export function contractError(event: IncomingEvent): string | null {
  const { type, feature, product_id } = event;
  if (requiredConsent(type) === null) return `type inconnu : ${String(type)}`;
  if (RECO_TYPES.includes(type as string)) {
    if (!RECO_FEATURES.includes(feature as string)) return `fonctionnalité de recommandation inconnue : ${String(feature)}`;
    if (typeof product_id !== "string") return "product_id manquant";
  }
  if (type === "feature_used" && !STORE_FEATURES.includes(feature as string)) {
    return `fonctionnalité du site inconnue : ${String(feature)}`;
  }
  if ((type === "product_viewed" || type === "added_to_cart") && typeof product_id !== "string") {
    return "product_id manquant";
  }
  return null;
}
