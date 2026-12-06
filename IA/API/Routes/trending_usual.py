from fastapi import APIRouter, HTTPException
from chargement import ressources

router = APIRouter()

@router.get("/recommendations/trending_usual/{user_id}")
def recommended_forU(user_id: str):
    """
    Fonction pour le trending and usuage.
    Les populaires marchent toujours (liste de secours pour un villageois inconnu)
    les habituels sont vides si le villageois n'a pas d'historique
    """
    reco = ressources["trending_usual"]
    return {
        "user_id": user_id,
        "usuals":  reco["usuals"].get(user_id, []),
        "popular": reco["popular"].get(user_id, reco["popular_defaut"]),
    }




#FS-0001