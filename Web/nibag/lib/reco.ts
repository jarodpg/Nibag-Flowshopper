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
