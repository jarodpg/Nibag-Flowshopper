export async function notifyOutOfStock(productIds: string[]) {
  const base = process.env.RECO_API_URL;
  if (!base || productIds.length === 0) return;
  try {
    await fetch(`${base}/stock/out`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_ids: productIds }),
      signal: AbortSignal.timeout(2000),
    });
  } catch (error) {
    console.error("Service de recommandation injoignable (rupture de stock) :", error);
  }
}

export async function recoStatus() {
  const base = process.env.RECO_API_URL;
  if (!base) return "non configuré";
  try {
    const res = await fetch(`${base}/health`, { signal: AbortSignal.timeout(2000) });
    return res.ok ? "disponible" : `erreur HTTP ${res.status}`;
  } catch {
    return "injoignable";
  }
}

export async function eraseVillager(userId: string) {
  const base = process.env.RECO_API_URL;
  if (!base) return false;
  try {
    const res = await fetch(`${base}/users/${encodeURIComponent(userId)}`, {
      method: "DELETE",
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
