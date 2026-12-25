from uuid import uuid4
import pytest
from fastapi.testclient import TestClient
from meal_swipe_tracker_and_planner.main import app, get_store, LedgerStore

@pytest.fixture
def client():
    store = LedgerStore()  # fresh data for each test
    app.dependency_overrides[get_store] = lambda: store
    yield TestClient(app)
    app.dependency_overrides.clear()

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


def test_put_plan_updates_summary(client):
    put_res = client.put(
        "/plan",
        json={
            "semester_cap": 100,
            "dining_dollars": 150.0,
            "name": "Block 100",
            "semester_start": "2026-08-25",
        },
    )
    assert put_res.status_code == 200

    summary = client.get("/summary").json()
    assert summary["swipes_remaining"] == 100
    assert summary["dining_dollars_left"] == 150.0