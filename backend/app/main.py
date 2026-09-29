from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes.products import router as products_router

app = FastAPI(title="La Petite Maison de l'Épouvante API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(products_router)

@app.get("/health")
def health():
    return {"status": "ok"}
