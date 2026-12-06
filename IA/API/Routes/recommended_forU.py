from fastapi import APIRouter, HTTPException
from chargement import ressources

router = APIRouter()

@router.get("/recommendations/recommanded_forY/{user_id}")
def recommended_forU(user_id: str):
    """
    Foncrtion qui va aller charger le model de recommander pour l'uytilisateur et  donner les 5 recommandations
    """
    reco = ressources["reco_for_you"]
    if user_id not in reco:
        raise HTTPException(status_code=404, detail="Produit inconnu")
    return {"product_id": user_id, "items": reco[user_id]}




#FS-0001