from fastapi import APIRouter, HTTPException
from chargement import ressources

router = APIRouter()

@router.get("/recommendations/buyagain/{user_id}")
def byt_again(user_id: str):
    """
    
    """
    reco = ressources["buy_again"]
    if user_id not in reco:
        raise HTTPException(status_code=404, detail="Produit inconnu")
    return {"user_id": user_id, "items": reco[user_id]}




#FS-0001