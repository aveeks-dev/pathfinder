import os
from dotenv import load_dotenv

load_dotenv()

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, SessionLocal
import models
from routes import auth, opportunities, ai
from seed_data import seed_opportunities


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables and seed data
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        count = db.query(models.Opportunity).count()
        if count == 0:
            print("Seeding database with opportunities...")
            seed_opportunities(db)
            print(f"Seeded {db.query(models.Opportunity).count()} opportunities.")
        else:
            print(f"Database already has {count} opportunities. Skipping seed.")
    finally:
        db.close()
    yield
    # Shutdown (nothing to clean up)


app = FastAPI(title="Pathfinder API", version="1.0.0", lifespan=lifespan)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(opportunities.router, prefix="/opportunities", tags=["opportunities"])
app.include_router(ai.router, prefix="/ai", tags=["ai"])


@app.get("/")
def root():
    return {"message": "Pathfinder API is running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
