from fastapi import APIRouter, HTTPException
from chargement import ressources

router = APIRouter()

@router.get("/recommendations/recommanded/{user_id}")
def similaires(product_id: str):
    """
    Foncrtion qui va aller charger le model de recommander pour l'uytilisateur
    """
    reco = ressources["buy_again"]
    if product_id not in reco:
        raise HTTPException(status_code=404, detail="Produit inconnu")
    return {"product_id": product_id, "items": reco[product_id]}




#FS-0001