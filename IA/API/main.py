from contextlib import asynccontextmanager
from fastapi import FastAPI
from chargement import charger_tout
from chargement import charger_tout, ressources

import Routes.similair as similair
import Routes.buy_again as buy_again
import Routes.recommended_forU as recommended_forU
import Routes.cold_start as cold_start
import Routes.trending_usual as trending_usual



@asynccontextmanager
async def lifespan(app: FastAPI):
    ressources.update(charger_tout())   # au lancement on lance tout les models et data necessaire
    yield   # server tourne
    ressources.clear()   # quand on stoppe


app = FastAPI(title="Flowshopper l'API IA fait en moins de 1 jour (si ca passe)", lifespan=lifespan)
app.include_router(similair.router)
app.include_router(buy_again.router)
app.include_router(recommended_forU.router)
app.include_router(cold_start.router)
app.include_router(trending_usual.router)

@app.get("/health")
def health():
    return {"status": "ok", "charge": list(ressources.keys())}