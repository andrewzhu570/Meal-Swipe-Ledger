import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

raw_origins = os.getenv(
    "CORS_ALLOW_ORIGINS",
    "https://localhost:3000,http://localhost:3000"
)
allow_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip]

app = FastAPI(title="Meal Swipe Tracker and Planner")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)