# This is the path of this file https://github.com/mohammadfaizan47/RecruitAI/blob/main/backend/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.candidates import router as candidates_router
from app.api.assistant import router as assistant_router
from app.api.notifications import router as notifications_router

app = FastAPI(
    title="RecruitAI API",
    description="AI-powered recruitment and ATS backend",
    version="1.0.0",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API routes
app.include_router(candidates_router)
app.include_router(assistant_router)
app.include_router(notifications_router)

@app.get("/")
def root():
    return {
        "message": "Welcome to RecruitAI API",
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "RecruitAI Backend",
    }
