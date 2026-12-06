import json
from collections import Counter
import numpy as np
import pandas as pd
from fastapi import APIRouter
from chargement import ressources


router = APIRouter()


def recommander_coldstart(declared_diets=None, declared_allergens=None, favorite_categories=None, top_k=5):

    # seul changeemnt ici on prend els valeurs non plus depuis un df ou autre mais directement depuis les informations qu'on a donne
    cs = ressources["cold_start"]
    knn_users = cs["knn_users"]
    mlb_diets = cs["mlb_diets"]
    mlb_allergens = cs["mlb_allergens"]
    mlb_cats = cs["mlb_cats"]
    users = cs["users"]
    early_products = cs["early_products"]
    global_popular_product = cs["global_popular_product"]
    catalog = cs["catalog"]
    

    # nettouyage au cas ou le web ou autre envoie des informations qui pourrait casser multilabel binaer
    def normalize_input(val):
        if not val:
            return []
        if isinstance(val,str):
            resultat = []
            for mot in val.split("|"):
                if mot.strip():
                    resultat.append(mot.strip())
            return resultat
        return list(val)

    diets = normalize_input( declared_diets)
    allergens = set( normalize_input(declared_allergens) )  # on fait avec set cra sinon pour .intersection ca larche aps
    fav_cats = normalize_input(favorite_categories)

    newclient_diet_vec = mlb_diets.transform( [diets])[0]
    newclient_all_vec = mlb_allergens.transform( [list(allergens) ] ) [0]
    newclient_cat_vec = mlb_cats.transform( [fav_cats] )[0]
    joined_vec = np.hstack([newclient_diet_vec, newclient_all_vec, newclient_cat_vec ]).reshape( 1 , -1)

    print(joined_vec.shape)
    print(joined_vec)

    # notre modele va cehrcher les 20 voisons du nouveau clients selon les données entré dans le formulaire
    distances, indices = knn_users.kneighbors(joined_vec)
    #score décart entre le new client et le voisin plus c proche de 0 plsu cest carré
    distances = distances[0]
    #numéro du villageois le plus proche -> genre 42 108 505 dans lordre du plus ressemblant
    indices = indices[0]

    # counter va initialiser tout nouvelle clé a 0 ici on part du principe que chaque productid donc PID part de 0
    product_scores = Counter()

    #on parcourt distances et indices ene meme temps 
    for dist, idx in zip(distances,indices):

        # on pondère, si le weight est inférieur ou égale a 0 on considère que cest trop éloigné on passe au voisin d'après
        weight = 1.0 - dist 
        if weight <= 0:
            continue

        # extrait l'id du voisin similaire au client nouveau
        neighbor_uid = users.iloc[idx]['user_id'] 

        # récupère les produits des premieres ocmmmandes du voisin similaires
        for pid in early_products.get(neighbor_uid, []):
            #stockage genre product id : le score
            product_scores[pid] += weight

    #trié les id des produitss dans notre storage du mieux notés au pire
    candidate_ids = [pid for pid, _ in product_scores.most_common()]
    #si liste vide on récup les produits les plis populaires
    if not candidate_ids:
        candidate_ids = global_popular_product
    # ici on place litéralement l'id fenre fs-6265 du produit en tant qu'index cest 10x mieux que l'index 0 1 2 3
    catalog_indexed = catalog.set_index('id')
    
    recommendations = []
    seen_pids = set()

    # on parcourt les produits voisins triés par score décroissant
    for pid in candidate_ids:
        if pid in seen_pids or pid not in catalog_indexed.index:
            continue
        seen_pids.add(pid)
        
        produit = catalog_indexed.loc[pid]
        
        #  le produit doit être en stock
        if produit['stock'] <= 0:
            continue
            
        #  aucun allergène déclaré ne doit être présent
        if allergens and allergens.intersection(produit['allergen_list']):
            continue
            
        #  lproduit doit respecter tous les régimes demandés
        if diets and not set(diets).issubset(set(produit['label_list'])):
            continue
            
        # On ajoute le produit validé à la liste finale
        recommendations.append({
            'product_id': pid,
            'name': produit['name'],
            'category': produit['category'],
            'price_bells': produit['price_bells'],
            'nutriscore': produit['nutriscore'],
            'score': round(product_scores.get(pid, 0.0), 3)
        })
        
        # Dès qu'on a nos top5 produits valides, on arrête la boucle
        if len(recommendations) >= top_k:
            break

    return pd.DataFrame(recommendations)    


@router.get("/recommendations/coldStart")
def cold_start(diets: str = "", allergens: str = "", categories: str = "", k: int = 5):
    """
        Recommandations pour un nouveau villageois, a partir des preferences declarees à sa premiere visite
    """
    df = recommander_coldstart(declared_diets=diets, declared_allergens=allergens, favorite_categories=categories, top_k=k)
    items = json.loads(df.to_json(orient="records"))

    # va aller regarder les diets et categorie et les mettre donc ona  par exemple : "pomme" "sucre"
    declare = ", ".join(x for x in [diets, categories] if x)
    for item in items:
        if declare:
            item["reason"] = f"Apprécié par des villageois aux préférences proches des vôtres ({declare})"
        else:
            item["reason"] = "Populaire chez les nouveaux villageois"

    return {"items": items}
