from fastapi import APIRouter, HTTPException
from chargement import ressources
from filtres import filtrer_allergenes
import pandas as pd

router = APIRouter()



def raison_similaire(a, b, catalogue):
    """Ce que les produits a et b ont en commun, et ce qui diffère (prix comparé seulement à base égale)."""
    pa, pb = catalogue.loc[a], catalogue.loc[b]
    morceaux = []
    if pa["subcategory"] == pb["subcategory"]:
        morceaux.append(f"même type de produit ({pb['subcategory']})")
    if pa["unit_price_basis"] == pb["unit_price_basis"]:
        if pb["unit_price_bells"] < pa["unit_price_bells"]:
            morceaux.append("moins cher")
        elif pb["unit_price_bells"] > pa["unit_price_bells"]:
            morceaux.append("plus cher")
    if pd.notna(pb["nutriscore"]) and (pd.isna(pa["nutriscore"]) or pb["nutriscore"] < pa["nutriscore"]):
        morceaux.append(f"Nutri-Score {pb['nutriscore']}")
    texte = ", ".join(morceaux) or "caractéristiques proches"
    return texte[0].upper() + texte[1:]



@router.get("/recommendations/similar/{product_id}")
def similaires(product_id: str, allergens: str = ""):
    """
    FOnction va aller chercher les 5 produits similaire de notre produit
    """
    reco = ressources["sim_produits"]
    if product_id not in reco:
        raise HTTPException(status_code=404, detail="Produit inconnu")
    catalogue = ressources["catalogue"].set_index("id")
    ids = filtrer_allergenes(reco[product_id], allergens)
    items = [{"product_id": b, "reason": raison_similaire(product_id, b, catalogue)} for b in ids]
    return {"product_id": product_id, "items": items}



#FS-0001