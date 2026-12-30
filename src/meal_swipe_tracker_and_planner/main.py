import os
from uuid import UUID
from zoneinfo import ZoneInfo
from fastapi import FastAPI, HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ValidationError, computed_field, model_validator
from datetime import date, datetime
from typing import Annotated
from fastapi import Depends
from contextlib import asynccontextmanager
from decimal import Decimal
from sqlalchemy import delete
from sqlmodel import Session, select, SQLModel
from .auth import router as auth_router, CurrentUser
from .models import User

from meal_swipe_tracker_and_planner.models import Plan, Swipe
from .database import engine, get_db


raw_origins = os.getenv(
    "CORS_ALLOW_ORIGINS",
    "https://localhost:3000,http://localhost:3000,http://localhost:5173,https://localhost:5173"
)
allow_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

@asynccontextmanager
async def lifespan(app: FastAPI):
    SQLModel.metadata.create_all(engine)
    yield

app = FastAPI(title="Meal Swipe Tracker and Planner", lifespan=lifespan)
app.include_router(auth_router)

SessionDep = Annotated[Session, Depends(get_db)]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PlanUpdate(BaseModel):
    semester_cap: int = Field(ge=0)
    dining_dollars: float = Field(ge=0.0)
    name: str | None = None
    semester_start: date 
    semester_end: date 

    @model_validator(mode="after")
    def check_semester_dates(self):
        if self.semester_end < self.semester_start:
            raise ValueError("semester_end must be on or after semester_start")
        return self

class PlanResponse(PlanUpdate):
    pass

class SwipeCreate(BaseModel):
    location: str
    is_meal_exchange: bool
    is_dining_dollars: bool
    dining_dollars: float | None = Field(None, ge=0.0)

    @model_validator(mode="after")
    def check_amount(self):
        if self.is_meal_exchange and self.is_dining_dollars:
            raise ValueError("meal exchange and dining dollars cannot both be selected")
        if self.is_dining_dollars and self.dining_dollars is None:
            raise ValueError("dining_dollars is required for a dining dollar purchase")
        return self

class SwipePatch(BaseModel):
    location: str | None = None
    is_meal_exchange: bool | None = None
    is_dining_dollars: bool | None = None
    dining_dollars: float | None = Field(None, ge=0.0)

class DiningDeposit(BaseModel):
    amount: float = Field(ge=0.0)

class SwipeResponse(SwipeCreate):
    timestamp: datetime
    id: UUID    

class SummaryResponse(BaseModel):
    name: str | None = None
    semester_cap: int = Field(ge=0)
    swipes_used: int = Field(ge=0)
    dining_dollars: float = Field(ge=0.0)
    dining_dollars_used: float = Field(ge=0.0)
    by_location: dict[str, int] = Field(default_factory=dict)
    meal_exchanges_count: int = Field(ge=0)
    elapsed_weeks: int = Field(ge=0)
    swipes_per_week_left: float = Field(ge=0.0)

    @computed_field
    @property
    def weekly_avg(self) -> float:
        return round(self.swipes_used / self.elapsed_weeks, 2) if self.elapsed_weeks > 0 else 0.0

    @computed_field
    @property
    def swipes_remaining(self) -> int:
        return max(self.semester_cap - self.swipes_used, 0)

    @computed_field
    @property
    def dining_dollars_left(self) -> float:
        return round(max(self.dining_dollars - self.dining_dollars_used, 0.0), 2)



def require_plan(db: SessionDep, user: User) -> Plan:
    plan = db.exec(select(Plan).where(Plan.user_id == user.id)).first()
    if not plan:
        raise HTTPException(status_code=404, detail="No plan set")
    return plan


def semester_week_counts(start: date, end: date, today: date) -> tuple[int, int]:
    if today < start:
        elapsed_weeks = 0
    else:
        elapsed_through = min(today, end)
        elapsed_weeks = (elapsed_through - start).days // 7 + 1

    if today > end:
        remaining_weeks = 0
    else:
        remaining_from = max(today, start)
        remaining_weeks = (end - remaining_from).days // 7 + 1

    return elapsed_weeks, remaining_weeks

@app.get("/plan", response_model=PlanResponse)
async def get_plan(db: SessionDep, user: CurrentUser):
    return require_plan(db, user)

@app.put("/plan", response_model=PlanResponse)
async def set_plan(payload: PlanUpdate, db: SessionDep, user: CurrentUser):
    plan = db.exec(select(Plan).where(Plan.user_id == user.id)).first()
    if not plan:
        plan = Plan(**payload.model_dump(), user_id=user.id)
        db.add(plan)
    else:
        plan.sqlmodel_update(payload.model_dump())
    db.exec(delete(Swipe).where(Swipe.user_id == user.id))
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan



@app.post("/swipes", response_model=SwipeResponse, status_code=201)
async def create_swipe(payload: SwipeCreate, db: SessionDep, user: CurrentUser):
    swipe = Swipe(**payload.model_dump(), user_id=user.id)
    db.add(swipe)
    db.commit()
    db.refresh(swipe)
    return swipe


@app.get("/swipes", response_model=list[SwipeResponse])
async def list_swipes(db: SessionDep, user: CurrentUser):
    return db.exec(select(Swipe).where(Swipe.user_id == user.id)).all()


@app.get("/swipes/{swipe_id}", response_model=SwipeResponse)
async def get_swipe(swipe_id: UUID, db: SessionDep, user: CurrentUser):
    swipe = db.exec(select(Swipe).where(Swipe.id == swipe_id, Swipe.user_id == user.id)).first()
    if not swipe:
        raise HTTPException(status_code=404, detail="Swipe not found")
    return swipe


@app.patch("/swipes/{swipe_id}", response_model=SwipeResponse)
async def patch_swipe(swipe_id: UUID, payload: SwipePatch, db: SessionDep, user: CurrentUser):
    swipe = db.exec(select(Swipe).where(Swipe.id == swipe_id, Swipe.user_id == user.id)).first()
    if not swipe:
        raise HTTPException(status_code=404, detail="Swipe not found")

    merged = swipe.model_dump() | payload.model_dump(exclude_unset=True)
    try:
        updated_swipe = SwipeResponse.model_validate(merged)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=jsonable_encoder(exc.errors())) from exc
    swipe.sqlmodel_update(updated_swipe.model_dump(exclude={"id", "timestamp"}))
    db.add(swipe)
    db.commit()
    db.refresh(swipe)
    return swipe

@app.post("/dining-deposit", response_model=PlanResponse, status_code=201)
async def dining_deposit(payload: DiningDeposit, db: SessionDep, user: CurrentUser):
    plan = require_plan(db, user)
    plan.dining_dollars += Decimal(str(payload.amount))
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan



@app.delete("/swipes/{swipe_id}", status_code=204)
async def delete_swipe(swipe_id: UUID, db: SessionDep, user: CurrentUser):
    swipe = db.exec(select(Swipe).where(Swipe.id == swipe_id, Swipe.user_id == user.id)).first()
    if not swipe:
        raise HTTPException(status_code=404, detail="Swipe not found")
    db.delete(swipe)
    db.commit()


@app.get("/summary", response_model=SummaryResponse)
async def get_summary(db: SessionDep, user: CurrentUser):
    plan = require_plan(db, user)
    entries = db.exec(select(Swipe).where(Swipe.user_id == user.id)).all()
    swipes = [e for e in entries if not e.is_dining_dollars]
    dining_dollars = [e for e in entries if e.is_dining_dollars]
    meal_exchanges = [e for e in swipes if e.is_meal_exchange]
    dollars_spent = round(sum(e.dining_dollars or 0 for e in dining_dollars if e.dining_dollars is not None), 2)

    today = datetime.now(ZoneInfo("America/New_York")).date()
    start = plan.semester_start
    end = plan.semester_end
    elapsed_weeks, weeks_remaining = semester_week_counts(start, end, today)
    swipes_remaining = max(plan.semester_cap - len(swipes), 0)
    swipes_per_week = round((swipes_remaining / weeks_remaining if weeks_remaining > 0 else 0), 2)
    by_location_dict = {}
    for e in swipes:
        by_location_dict[e.location] = by_location_dict.get(e.location, 0) + 1
    summary = SummaryResponse(
        semester_cap=plan.semester_cap,
        dining_dollars=plan.dining_dollars,
        dining_dollars_used = dollars_spent,
        meal_exchanges_count = len(meal_exchanges),
        by_location = by_location_dict,
        elapsed_weeks = elapsed_weeks,
        swipes_used = len(swipes),
        name=plan.name,
        swipes_per_week_left = swipes_per_week,
    )
    return summary
    