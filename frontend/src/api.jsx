const BASE_URL = "http://127.0.0.1:8000/api"; // ✅ match backend prefix

// ✅ Login endpoint (same)
export async function loginGuard(username, password) {
  const res = await fetch(`${BASE_URL}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username, password }),
  });
  return res.json();
}

// ✅ Submit patrol log
export async function submitPatrolData({ guard_id, route_id, checkpoint_id, location }) {
  const payload = {
    guard_id,
    route_id,
    checkpoint_id,
    gps_lat: location.lat,
    gps_lng: location.lng,
    status: "completed",
  };

  console.log("📡 Sending patrol log:", payload);

  const res = await fetch(`${BASE_URL}/patrol_logs/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  console.log("✅ Backend response:", data);
  return data;
}

// ✅ Fetch all patrol logs (admin)
export async function getPatrols() {
  try {
    const res = await fetch(`${BASE_URL}/patrol_logs`);
    if (!res.ok) throw new Error("Failed to fetch patrol logs");
    return await res.json();
  } catch (err) {
    console.error("Error fetching patrol logs:", err);
    return [];
  }
}
