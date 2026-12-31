from sqlmodel import DateTime, SQLModel, Field
from uuid import UUID, uuid4
from datetime import datetime, date
from zoneinfo import ZoneInfo
from decimal import Decimal

class Swipe(SQLModel, table=True):
    location: str 
    id: UUID = Field(default_factory=uuid4, primary_key = True)
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(ZoneInfo("America/New_York")),
        sa_type=DateTime(timezone=True),
    )
    is_meal_exchange: bool | None = None
    is_dining_dollars: bool | None = None
    dining_dollars: float | None = Field(None, ge=0.0)
    user_id: UUID | None = Field(None, foreign_key="users.id")

class Plan(SQLModel, table=True):
    id: UUID = Field(default_factory=uuid4, primary_key = True)
    name: str | None = None
    semester_cap: int
    semester_start: date
    semester_end: date
    dining_dollars: Decimal = Field(ge=0.0)
    user_id: UUID | None = Field(None, foreign_key="users.id")

class User(SQLModel, table=True):
    __tablename__ = "users"
    id: UUID = Field(default_factory=uuid4, primary_key = True)
    email: str = Field(unique=True, index=True)
    password_hash: str

if __name__ == "__main__": 
    from .database import engine

    SQLModel.metadata.create_all(engine)
    print("Tables created successfully.")

