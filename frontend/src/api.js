const API = "http://localhost:8000";

async function request(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json"
        }
    });
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.status === 204 ? null : response.json();
}

export async function getSummary() {
    const result = await request("/summary");
    return result;
}

export async function getSwipes() {
    const result = await request("/swipes");
    return result;
}

export async function createSwipe(swipe) {
    const result = await request("/swipes", {
        method: "POST",
        body: JSON.stringify(swipe)
    });
    return result;
}

export async function getPlan() {
    const result = await request("/plan");
    return result;
}

export async function createPlan(plan) {
    const result = await request("/plan", {
        method: "PUT",
        body: JSON.stringify(plan)
    });
    return result;
}

export async function listSwipes() {
    const result = await request("/swipes");
    return result;
}

export async function diningDeposit(deposit) {
    const result = await request("/dining-deposit", {
        method: "POST",
        body: JSON.stringify(deposit)
    });
    return result;
}

export async function patchSwipe(swipe_id, swipe) {
    const result = await request(`/swipes/${swipe_id}`, {
        method: "PATCH",
        body: JSON.stringify(swipe)
    });
    return result;
}

export async function deleteSwipe(swipe_id) {
    const result = await request(`/swipes/${swipe_id}`, {
        method: "DELETE"
    });
    return result;
}