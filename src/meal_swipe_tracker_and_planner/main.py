import os
from uuid import UUID, uuid4
from dataclasses import dataclass, field
from zoneinfo import ZoneInfo
from fastapi import FastAPI, HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ValidationError, computed_field, model_validator
from datetime import date, datetime
from typing import Annotated
from fastapi import Depends, Header

raw_origins = os.getenv(
    "CORS_ALLOW_ORIGINS",
    "https://localhost:3000,http://localhost:3000,http://localhost:5173,https://localhost:5173"
)
allow_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

app = FastAPI(title="Meal Swipe Tracker and Planner")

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
    semester_start: date = date(2026, 8, 25)

class PlanResponse(PlanUpdate):
    pass

class SwipeCreate(BaseModel):
    location: str
    is_meal_exchange: bool
    is_dining_dollars: bool
    dining_dollars: float | None = Field(None, ge=0.0)

    @model_validator(mode="after")
    def check_amount(self):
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

@dataclass
class LedgerStore:
    plan: PlanResponse = field(default_factory=lambda:PlanResponse(semester_cap=160, name="Block 160", dining_dollars=300))
    swipes: dict[UUID, SwipeResponse] = field(default_factory=dict)

STORE = LedgerStore()

def get_store() -> LedgerStore:
    return STORE

async def require_client_version(
    x_client_version: Annotated[str | None, Header()] = None,
) -> str | None:
    return x_client_version


StoreDep = Annotated[LedgerStore, Depends(get_store)]
ClientVersionDep = Annotated[str | None, Depends(require_client_version)]

@app.get("/plan", response_model=PlanResponse)
async def get_plan(store: StoreDep):
    return store.plan


@app.put("/plan", response_model=PlanResponse)
async def set_plan(payload: PlanUpdate, store: StoreDep):
    store.plan = PlanResponse(**payload.model_dump())
    store.swipes.clear()
    return store.plan



@app.post("/swipes", response_model=SwipeResponse, status_code=201)
async def create_swipe(payload: SwipeCreate, store: StoreDep):
    if not store.plan:
        raise HTTPException(status_code=400, detail="No plan set")
    swipe_id = uuid4()
    created_swipe = SwipeResponse(
        id=swipe_id,
        timestamp=datetime.now(ZoneInfo("America/New_York")),
        location=payload.location,
        is_meal_exchange=payload.is_meal_exchange,
        is_dining_dollars=payload.is_dining_dollars,
        dining_dollars=payload.dining_dollars,
    )
    store.swipes[swipe_id] = created_swipe
    return created_swipe


@app.get("/swipes", response_model=list[SwipeResponse])
async def list_swipes(store: StoreDep):
    return list(store.swipes.values())


@app.get("/swipes/{swipe_id}", response_model=SwipeResponse)
async def get_swipe(swipe_id: UUID, store: StoreDep):
    swipe = store.swipes.get(swipe_id)
    if not swipe:
        raise HTTPException(status_code=404, detail="Swipe not found")
    return swipe


@app.patch("/swipes/{swipe_id}", response_model=SwipeResponse)
async def patch_swipe(swipe_id: UUID, payload: SwipePatch, store: StoreDep):
    swipe = store.swipes.get(swipe_id)
    if not swipe:
        raise HTTPException(status_code=404, detail="Swipe not found")

    merged = swipe.model_dump() | payload.model_dump(exclude_unset=True)
    try:
        updated_swipe = SwipeResponse.model_validate(merged)
    except ValidationError as exc:
        raise HTTPException(status_code=422, detail=jsonable_encoder(exc.errors())) from exc

    store.swipes[swipe_id] = updated_swipe
    return updated_swipe

@app.post("/dining-deposit", response_model=PlanResponse, status_code=201)
async def dining_deposit(payload: DiningDeposit, store: StoreDep):
    if not store.plan:
        raise HTTPException(status_code=400, detail="No plan set")
    store.plan.dining_dollars += payload.amount
    return store.plan



@app.delete("/swipes/{swipe_id}", status_code=204)
async def delete_swipe(swipe_id: UUID, store: StoreDep):
    deleted = store.swipes.pop(swipe_id, None)
    if deleted is None:
        raise HTTPException(status_code=404, detail="Swipe not found")


@app.get("/summary", response_model=SummaryResponse)
async def get_summary(store: StoreDep):
    entries = list(store.swipes.values())
    swipes = [e for e in entries if not e.is_dining_dollars]
    dining_dollars = [e for e in entries if e.is_dining_dollars]
    meal_exchanges = [e for e in swipes if e.is_meal_exchange]
    dollars_spent = round(sum(e.dining_dollars or 0 for e in dining_dollars if e.dining_dollars is not None), 2)

    today = date.today()
    start = store.plan.semester_start
    weeks = (today - start).days // 7 + 1
    by_location_dict = {}
    for e in swipes:
        by_location_dict[e.location] = by_location_dict.get(e.location, 0) + 1
    summary = SummaryResponse(
        semester_cap=store.plan.semester_cap,
        dining_dollars=store.plan.dining_dollars,
        dining_dollars_used = dollars_spent,
        meal_exchanges_count = len(meal_exchanges),
        by_location = by_location_dict,
        elapsed_weeks = max(weeks, 1),
        swipes_used = len(swipes),
        name=store.plan.name
    )
    return summary
    