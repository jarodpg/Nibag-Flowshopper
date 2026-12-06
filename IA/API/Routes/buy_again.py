from fastapi import APIRouter, HTTPException
from chargement import ressources
from filtres import filtrer_allergenes


router = APIRouter()

@router.get("/recommendations/buyagain/{user_id}")
def byt_again(user_id: str, allergens: str = ""):
    """
    
    """
    reco = ressources["buy_again"]
    if user_id not in reco:
        raise HTTPException(status_code=404, detail="Produit inconnu")
    return {"user_id": user_id, "items": filtrer_allergenes(reco[user_id], allergens, k=10  )}




#FS-0001