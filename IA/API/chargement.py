import os
import json
import joblib
import pandas as pd

MODELES = os.getenv("RECO_MODEL_EMPLACEMENT", "models")
DATA = os.getenv("RECO_CSV_EMPLACEMENT", "Data")

ressources = {}

def charger_tout():
    """
        Fonction pour charger une seule fois les modeles et les donnees.
    """
    return {
        "buy_again": joblib.load(f"{MODELES}/buy_again.joblib"),
        "cold_start": joblib.load(f"{MODELES}/coldstart.joblib"),
        "sim_produits": joblib.load(f"{MODELES}/similaires_product.joblib"),
        "reco_for_you": joblib.load(f"{MODELES}/reco_for_you.joblib"),
        "trending_usual": joblib.load(f"{MODELES}/trending_usual.joblib"),          
        "cartes_ponderees": pd.read_pickle(f"{MODELES}/cartes_ponderees.pkl"),
        "params": json.load(open(f"{MODELES}/params.json")),
        "catalogue": pd.read_csv(f"{DATA}/flowshopper_catalog.csv"),
        "villageois": pd.read_csv(f"{DATA}/flowshopper_users.csv"),
        "commandes": pd.read_csv(f"{DATA}/flowshopper_orders.csv"),
    }