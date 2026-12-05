from contextlib import asynccontextmanager
from fastapi import FastAPI
from chargement import charger_tout

ressources = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    ressources.update(charger_tout())   # au lancement on lance tout les models et data necessaire
    yield   # server tourne
    ressources.clear()   # quand on stoppe


app = FastAPI(title="Flowshopper l'API IA fait en moins de 1 jour (si ca passe)", lifespan=lifespan)


@app.get("/health")
def health():
    return {"status": "ok", "charge": list(ressources.keys())}



from fastapi import HTTPException

@app.get("/recommendations/similar/{product_id}")
def similaires(product_id: str):
    reco = ressources["reco_similaires"]
    if product_id not in reco:
        raise HTTPException(status_code=404, detail="Produit inconnu")
    return {"product_id": product_id, "items": reco[product_id]}