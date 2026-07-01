from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from backend.database.connection import engine, Base
from backend.api import auth, datasets, dashboards

# Initialize all database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SmartDash AI Backend API",
    description="Backend services for parsing datasets, generating AI recommendations, visual profiling, and managing user dashboards.",
    version="1.0.0"
)

# Configure CORS so the Next.js React frontend can connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development, allow all origins. Can be restricted to ["http://localhost:3000"] in production.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers under /api/v1 prefix
app.include_router(auth.router, prefix="/api/v1")
app.include_router(datasets.router, prefix="/api/v1")
app.include_router(dashboards.router, prefix="/api/v1")

@app.get("/api/v1/health")
def health_check():
    return {"status": "ok", "app": "SmartDash AI Backend API"}

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
