from fastapi import APIRouter, HTTPException
from chargement import ressources
from filtres import filtrer_allergenes


router = APIRouter()

@router.get("/recommendations/trending_usual/{user_id}")
def recommended_forU(user_id: str, allergens: str = ""):
    """
    Fonction pour le trending and usuage.
    Les populaires marchent toujours (liste de secours pour un villageois inconnu)
    les habituels sont vides si le villageois n'a pas d'historique
    """
    reco = ressources["trending_usual"]
    return {
        "user_id": user_id,
        "usuals":  filtrer_allergenes(reco["usuals"].get(user_id, []), allergens, k=10),
        "popular": filtrer_allergenes(reco["popular"].get(user_id, reco["popular_defaut"]), allergens, k=10),
    }




#FS-0001