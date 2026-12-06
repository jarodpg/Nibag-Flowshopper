#Simu pour testerœ
import argparse 
import json 
import os
import random 
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

# On lit tout les profils de villageois simulés dans simulator/profiles.json pour pouvoir les emuler
PROFILES = json.loads((Path(__file__).parent / "profiles.json").read_text(encoding="utf-8"))
EMAIL_DOMAIN = "simulateur.nibag"



class Villager:
    def __init__(self, base):
        self.base = base #on met l'adresse du site
        self.cookie = ""  # et on garde le cookie de connection

    #on gere l'appel avec le site
    def call(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        # auth de l'userœ
        headers = {"Content-Type": "application/json", "Cookie": self.cookie}
        req = urllib.request.Request(self.base + path, data=data, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=10) as res: 
                
                self.keep_session(res.headers.get_all("Set-Cookie") or [])
                return res.status, json.loads(res.read() or b"null")
        except urllib.error.HTTPError as error:
            # 
            return error.code, json.loads(error.read() or b"null")

# on garde le cookie de session pour les appels suivants
    def keep_session(self, cookies):
        for cookie in cookies:
            if cookie.startswith("session="):
                self.cookie = cookie.split(";")[0]


# Recherche des produits + renvoie la liste des produits trouvés.
# Si le site ne répond rien d'utilisable, renvoie une liste vide au lieu de planter.
def find_products(villager, query):
    _, found = villager.call("GET", "/api/products?" + urllib.parse.urlencode({"q": query}))
    return (found or {}).get("items") or []


# Joue la visite complète d'un villageois selon son profil, et renvoie une phrase de résultat.
def play(base, name, profile, index, pause):
    villager = Villager(base)
    # email unique (pour ne pas se faire refuser l'inscription par le site)
    email = f"{name}-{int(time.time() * 1000)}-{index}@{EMAIL_DOMAIN}"

    # 1 simu de l'inscription du villageois, avec un mot de passe fixe pour tous les profils
    status, _ = villager.call("POST", "/api/auth/register", {"email": email, "password": "simulateur1!", "firstName": name.capitalize()})
    if status != 201:
        return f"inscription refusée ({status})"

    # 2 simu du consentement du villageois selon le profil (ex. "personalization": true, "analytics": false)
    villager.call("PUT", "/api/me/consents", profile["consents"])

    # 3 recherche de produits selon le profil de l'utilisateur
    products = find_products(villager, profile["search"]) or find_products(villager, "")
    if not products:
        return "aucun produit trouvé"

    # 4 pour chaque étape du profil, on décide si elle a lieu selon la "chance" (ex. 0.7 = 7 fois sur 10), puis on choisit un produit au hasard parmi les résultats, et on construit l'événement correspondant.
    events = []
    for step in profile["steps"]:
        # "chance": 0.7 -> l'étape a lieu 7 fois sur 10 (sans "chance" : toujours)
        if random.random() > step.get("chance", 1):
            continue
        # petite pause entre deux actions, comme un vrai villageois qui lit la page
        time.sleep(random.uniform(0.2, pause))
        product = random.choice(products)["id"]  # un produit au hasard parmi les résultats
        # l'événement reprend le type et la fonctionnalité de l'étape, ex. {"type": "reco_shown", "feature": "similar"}
        event = {key: step[key] for key in ("type", "feature") if key in step}
        # on ajoute le produit, sauf pour feature_used (usage du site, sans produit)
        # et pour no_product (erreur faite exprès par le profil hors_contrat)
        if step["type"] != "feature_used" and not step.get("no_product"):
            event["product_id"] = product
        # "cart": true -> on ajoute vraiment le produit au panier du villageois
        if step.get("cart"):
            villager.call("POST", "/api/basket/items", {"productId": product})
        events.append(event)

    status, result = villager.call("POST", "/api/events", {"session_id": str(uuid.uuid4()), "simulated": True, "events": events})
    return f"{len(events)} événements envoyés, réponse {status} {result}"


def main():
    #option disponible pour choisir le profil de villageois à simuler, le nombre de villageois par profil
    parser = argparse.ArgumentParser(description="Simulateur de trafic Flowshopper")
    parser.add_argument("profile", nargs="?", choices=sorted(PROFILES), help="un seul profil (par défaut : tous)")
    parser.add_argument("-n", "--villagers", type=int, default=3, help="villageois par profil (défaut : 3)")
    parser.add_argument("--pause", type=float, default=1.0, help="secondes de pause max entre deux actions et entre deux villageois (défaut : 1)")
    parser.add_argument("--url", default=os.environ.get("SITE_URL", "http://localhost:3000"), help="adresse du site")
    args = parser.parse_args()

    # on joue tt les vilajois pour le profil choisi (ou tous les profils), et on affiche le résultat de chaque villageois.
    for name in [args.profile] if args.profile else sorted(PROFILES):
        for index in range(args.villagers):
            print(f"{name} #{index + 1} : {play(args.url, name, PROFILES[name], index, args.pause)}", flush=True)
            # pause entre deux villageois : on voit le back-office se mettre à jour en direct
            time.sleep(args.pause)

if __name__ == "__main__":
    main()
