import pandas as pd
from chargement import ressources

# faut quon verifie ici c'est comment un inconnu
INCONNU = "NaN"


def filtrer_allergenes(produits, allergens="", k=5):
    """Garde les k premiers produits sans allergène déclaré.
    allergens : allergies déclarées, séparées par | (ex. 'gluten|milk'), envoyées par le site.
    Un produit dont les allergènes sont inconnus n'est jamais considéré comme sûr."""
    allergies = {a.strip() for a in allergens.split("|") if a.strip()}
    if not allergies:
        return produits[:k]

    allergenes_produit = ressources["catalogue"].set_index("id")["allergens"]
    resultat = []
    for p in produits:
        pid = p["product_id"] if isinstance(p, dict) else p
        valeur = allergenes_produit.get(pid)
        if valeur == INCONNU:
            continue
        if pd.notna(valeur) and allergies & set(str(valeur).split("|")):
            continue
        resultat.append(p)
        if len(resultat) == k:
            break
    return resultat