from fastapi import APIRouter, HTTPException
from chargement import ressources

router = APIRouter()

@router.get("/recommendations/similar/{product_id}")
def similaires(product_id: str):
    """
    FOnction va aller chercher les 5 produits similaire de notre produit
    """
    reco = ressources["sim_produits"]
    if product_id not in reco:
        raise HTTPException(status_code=404, detail="Produit inconnu")
    return {"product_id": product_id, "items": reco[product_id]}



#FS-0001