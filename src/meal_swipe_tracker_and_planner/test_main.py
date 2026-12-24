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

def test_missing_swipe(client):
    assert client.get(f"/swipes/{uuid4()}").status_code == 404