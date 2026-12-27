from uuid import uuid4
from decimal import Decimal
from datetime import date, timedelta
from importlib import import_module
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel, Session, create_engine
from meal_swipe_tracker_and_planner.models import Plan

main = import_module("meal_swipe_tracker_and_planner.main")

@pytest.fixture
def client(monkeypatch):
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    monkeypatch.setattr(main, "engine", test_engine)

    def override_get_db():
        with Session(test_engine) as session:
            yield session

    main.app.dependency_overrides[main.get_db] = override_get_db
    SQLModel.metadata.create_all(test_engine)
    with Session(test_engine) as session:
        session.add(Plan(
            name="Block 160",
            semester_cap=160,
            semester_start=date(2026, 8, 25),
            semester_end=date(2026, 12, 31),
            dining_dollars=Decimal("300.00"),
        ))
        session.commit()

    try:
        with TestClient(main.app) as test_client:
            yield test_client
    finally:
        main.app.dependency_overrides.clear()
        test_engine.dispose()

def test_summary(client):
    swipe = {"location": "Dining Hall", "is_meal_exchange": False, "is_dining_dollars": False}
    purchase = {"location": "Cafe", "is_meal_exchange": False,
                "is_dining_dollars": True, "dining_dollars": 12}
    assert client.post("/swipes", json=swipe).status_code == 201
    assert client.post("/swipes", json=purchase).status_code == 201

    data = client.get("/summary").json()
    assert data["swipes_used"] == 1
    assert data["swipes_remaining"] == 159
    assert data["dining_dollars_used"] == 12
    assert data["dining_dollars_left"] == 288
    assert data["by_location"] == {"Dining Hall": 1}

def test_list_swipes(client):
    swipe = {"location": "Dining Hall", "is_meal_exchange": False, "is_dining_dollars": False}
    assert client.post("/swipes", json=swipe).status_code == 201

    res = client.get("/swipes")
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["location"] == "Dining Hall"
    assert data[0]["id"]
    assert data[0]["timestamp"]


def test_missing_swipe(client):
    assert client.get(f"/swipes/{uuid4()}").status_code == 404

def test_delete_swipe_idempotency(client):
    res = client.post(
        "/swipes",
        json={"location": "The Den", "is_meal_exchange": False, "is_dining_dollars": False},
    )
    assert res.status_code == 201
    swipe_id = res.json()["id"]

    assert client.delete(f"/swipes/{swipe_id}").status_code == 204
    assert client.delete(f"/swipes/{swipe_id}").status_code == 404


def test_patch_swipe_invalid_dining_dollars(client):
    res = client.post(
        "/swipes",
        json={"location": "The Den", "is_meal_exchange": False, "is_dining_dollars": False},
    )
    swipe_id = res.json()["id"]

    patch_res = client.patch(
        f"/swipes/{swipe_id}",
        json={"is_dining_dollars": True},
    )
    assert patch_res.status_code == 422


def test_patch_swipe_rejects_meal_exchange_and_dining_dollars(client):
    res = client.post(
        "/swipes",
        json={"location": "The Den", "is_meal_exchange": False, "is_dining_dollars": False},
    )
    swipe_id = res.json()["id"]

    patch_res = client.patch(
        f"/swipes/{swipe_id}",
        json={"is_meal_exchange": True, "is_dining_dollars": True},
    )
    assert patch_res.status_code == 422


def test_put_plan_updates_summary(client):
    put_res = client.put(
        "/plan",
        json={
            "semester_cap": 100,
            "dining_dollars": 150.0,
            "name": "Block 100",
            "semester_start": "2026-08-25",
            "semester_end": "2026-12-31",
        },
    )
    assert put_res.status_code == 200

    summary = client.get("/summary").json()
    assert summary["swipes_remaining"] == 100
    assert summary["dining_dollars_left"] == 150.0


def test_put_plan_clears_existing_swipes(client):
    swipe_res = client.post(
        "/swipes",
        json={"location": "Dining Hall", "is_meal_exchange": False, "is_dining_dollars": False},
    )
    assert swipe_res.status_code == 201

    plan_res = client.put(
        "/plan",
        json={
            "semester_cap": 100,
            "dining_dollars": 150.0,
            "name": "New Semester",
            "semester_start": "2026-08-25",
            "semester_end": "2026-12-31",
        },
    )
    assert plan_res.status_code == 200
    assert client.get("/swipes").json() == []

    summary = client.get("/summary").json()
    assert summary["name"] == "New Semester"
    assert summary["swipes_used"] == 0
    assert summary["swipes_remaining"] == 100
    assert summary["by_location"] == {}


def test_summary_weekly_swipes_left_never_goes_negative(client):
    plan_res = client.put(
        "/plan",
        json={
            "semester_cap": 0,
            "dining_dollars": 150.0,
            "name": "No Swipes",
            "semester_start": "2026-08-25",
            "semester_end": "2026-12-31",
        },
    )
    assert plan_res.status_code == 200

    swipe_res = client.post(
        "/swipes",
        json={"location": "Dining Hall", "is_meal_exchange": False, "is_dining_dollars": False},
    )
    assert swipe_res.status_code == 201

    summary_res = client.get("/summary")
    assert summary_res.status_code == 200
    assert summary_res.json()["swipes_per_week_left"] == 0


def test_semester_week_counts_stay_within_semester_dates():
    start = date(2026, 8, 25)
    end = date(2026, 12, 31)

    assert main.semester_week_counts(start, end, start - timedelta(days=1)) == (0, 19)
    assert main.semester_week_counts(start, end, start) == (1, 19)
    assert main.semester_week_counts(start, end, end) == (19, 1)
    assert main.semester_week_counts(start, end, end + timedelta(days=1)) == (19, 0)


def test_put_plan_rejects_end_before_start(client):
    response = client.put(
        "/plan",
        json={
            "semester_cap": 100,
            "dining_dollars": 150.0,
            "name": "Invalid Dates",
            "semester_start": "2026-12-31",
            "semester_end": "2026-12-30",
        },
    )
    assert response.status_code == 422