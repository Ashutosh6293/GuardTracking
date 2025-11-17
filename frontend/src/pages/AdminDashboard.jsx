import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Tooltip,
} from "react-leaflet";
import L from "leaflet";
import { getPatrols } from "../api";
import "../App.css";
import "leaflet/dist/leaflet.css";

// ✅ Fix Leaflet default icon paths
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// ✅ Custom marker colors
const greenIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
const redIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
const blueIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const getCheckpointIcon = (index, total, covered) => {
  if (covered) return greenIcon;
  if (index === 0) return greenIcon;
  if (index === total - 1) return redIcon;
  return blueIcon;
};

export default function AdminDashboard() {
  const [patrols, setPatrols] = useState([]);
  const [checkpoints, setCheckpoints] = useState([]);
  const [form, setForm] = useState({ name: "", number: "", lat: "", lng: "" });
  const [loading, setLoading] = useState(false);
  const [routeName, setRouteName] = useState("");
  const [selectedCheckpoints, setSelectedCheckpoints] = useState([]);
  const [routePath, setRoutePath] = useState([]);
  const [showQRTable, setShowQRTable] = useState(false);

  // ✅ Fetch patrol logs
  useEffect(() => {
    (async () => {
      try {
        const data = await getPatrols();
        console.log("📋 Patrol Logs Response:", data);
        if (data?.logs && Array.isArray(data.logs)) setPatrols(data.logs);
        else if (Array.isArray(data)) setPatrols(data);
        else setPatrols([]);
      } catch (err) {
        console.error("🚨 Patrol logs fetch error:", err);
        setPatrols([]);
      }
    })();
  }, []);

  // ✅ Fetch checkpoints
  const fetchCheckpoints = async () => {
    try {
      const res = await fetch("http://127.0.0.1:8000/api/checkpoints");
      const data = await res.json();
      if (data.ok) setCheckpoints(data.checkpoints || []);
    } catch (err) {
      console.error("🚨 Error fetching checkpoints:", err);
    }
  };

  useEffect(() => {
    fetchCheckpoints();
  }, []);

  // ✅ Get current location
  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          setForm({
            ...form,
            lat: pos.coords.latitude.toFixed(6),
            lng: pos.coords.longitude.toFixed(6),
          }),
        () => alert("Location permission denied.")
      );
    } else alert("Geolocation not supported.");
  };

  // ✅ Create checkpoint
  const handleCreateCheckpoint = async () => {
    const { name, number, lat, lng } = form;
    if (!name || !number || !lat || !lng) {
      alert("Please fill all fields!");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/api/checkpoints/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, number, lat, lng }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        alert("✅ Checkpoint created successfully!");
        setForm({ name: "", number: "", lat: "", lng: "" });
        fetchCheckpoints();
      } else {
        alert(data.detail || "Error creating checkpoint");
      }
    } catch (err) {
      alert("Server Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Create route
  const handleCreateRoute = async () => {
    if (!routeName || selectedCheckpoints.length === 0) {
      alert("Please enter route name and select checkpoints!");
      return;
    }

    const payload = {
      name: routeName,
      checkpoint_ids: selectedCheckpoints.map((id) => Number(id)),
    };

    try {
      const res = await fetch("http://127.0.0.1:8000/api/routes/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        alert(`✅ Route "${data.name}" created successfully!`);
        const points = checkpoints
          .filter((cp) => selectedCheckpoints.includes(cp.id))
          .map((cp) => [parseFloat(cp.lat), parseFloat(cp.lng)]);
        setRoutePath(points);
      } else {
        alert(data.detail || "Error creating route");
      }
    } catch (err) {
      alert("Server Error: " + err.message);
    }
  };

  // ✅ Toggle checkpoint
  const toggleCheckpoint = (id) => {
    setSelectedCheckpoints((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // ✅ Assign route
  const AssignRoute = () => {
    const [guards, setGuards] = useState([]);
    const [routes, setRoutes] = useState([]);
    const [selectedGuard, setSelectedGuard] = useState("");
    const [selectedRoute, setSelectedRoute] = useState("");
    const [date, setDate] = useState("");

    useEffect(() => {
      const fetchGuards = async () => {
        const res = await fetch("http://127.0.0.1:8000/api/users?role=guard");
        const data = await res.json();
        if (res.ok) setGuards(data.users || []);
      };
      const fetchRoutes = async () => {
        const res = await fetch("http://127.0.0.1:8000/api/routes");
        const data = await res.json();
        setRoutes(Array.isArray(data.routes) ? data.routes : data);
      };
      fetchGuards();
      fetchRoutes();
    }, []);

    const handleAssign = async () => {
      if (!selectedGuard || !selectedRoute || !date) {
        alert("⚠️ Please select all fields!");
        return;
      }

      const payload = {
        guard_id: Number(selectedGuard),
        route_id: Number(selectedRoute),
        date,
      };

      const res = await fetch("http://127.0.0.1:8000/api/assignments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) alert("✅ Route assigned successfully!");
      else alert(data.detail || "Error assigning route");
    };

    return (
      <div>
        <select
          value={selectedGuard}
          onChange={(e) => setSelectedGuard(e.target.value)}
        >
          <option value="">Select Guard</option>
          {guards.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <select
          value={selectedRoute}
          onChange={(e) => setSelectedRoute(e.target.value)}
        >
          <option value="">Select Route</option>
          {routes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <button onClick={handleAssign}>Assign Route</button>
      </div>
    );
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>🛡️ Admin Dashboard</h1>

      {/* ✅ Create Checkpoint */}
      <div>
        <h2>📍 Create Checkpoint</h2>
        <input
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          placeholder="Number"
          value={form.number}
          onChange={(e) => setForm({ ...form, number: e.target.value })}
        />
        <input
          placeholder="Latitude"
          value={form.lat}
          onChange={(e) => setForm({ ...form, lat: e.target.value })}
        />
        <input
          placeholder="Longitude"
          value={form.lng}
          onChange={(e) => setForm({ ...form, lng: e.target.value })}
        />
        <button onClick={getCurrentLocation}>📍 Use My Location</button>
        <button onClick={handleCreateCheckpoint}>
          {loading ? "Saving..." : "Generate QR"}
        </button>
      </div>

      {/* ✅ Create Route with 4 columns */}
      <div style={{ marginTop: "30px" }}>
        <h2>🗺️ Create Route</h2>
        <input
          placeholder="Route Name"
          value={routeName}
          onChange={(e) => setRouteName(e.target.value)}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "8px",
            marginTop: "10px",
          }}
        >
          {checkpoints.map((cp) => (
            <label
              key={cp.id}
              style={{
                background: selectedCheckpoints.includes(cp.id)
                  ? "#dff7d8"
                  : "#8e1313ff",
                border: "1px solid #ccc",
                borderRadius: "8px",
                padding: "8px",
                textAlign: "center",
              }}
            >
              <input
                type="checkbox"
                checked={selectedCheckpoints.includes(cp.id)}
                onChange={() => toggleCheckpoint(cp.id)}
              />
              <div>
                <b>{cp.number}</b> <br /> {cp.name}
              </div>
            </label>
          ))}
        </div>
        <button onClick={handleCreateRoute} style={{ marginTop: "10px" }}>
          🚀 Create Route
        </button>
      </div>

      {/* ✅ Assign Route */}
      <div style={{ marginTop: "40px" }}>
        <h2>🧾 Assign Route to Guard</h2>
        <AssignRoute />
      </div>

      {/* ✅ Patrol Logs */}
      <div style={{ marginTop: "40px" }}>
        <h2>📋 Patrol Logs</h2>
        <table border="1" cellPadding="6" width="100%">
          <thead>
            <tr style={{ background: "#222", color: "#fff" }}>
              <th>ID</th>
              <th>Guard</th>
              <th>Route</th>
              <th>Checkpoint</th>
              <th>Time</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {Array.isArray(patrols) && patrols.length > 0 ? (
              patrols.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.guard_name}</td>
                  <td>{p.route_name}</td>
                  <td>{p.checkpoint_name}</td>
                  <td>{new Date(p.time).toLocaleString()}</td>
                  <td>{p.status}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" align="center">
                  No patrol logs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ✅ Map */}
      <div style={{ marginTop: "40px", height: "500px" }}>
        <h2>🗺️ Route Map</h2>
        <MapContainer
          center={routePath.length ? routePath[0] : [20.5937, 78.9629]}
          zoom={routePath.length ? 13 : 5}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {routePath.length > 0 && (
            <Polyline positions={routePath} color="green" weight={4} />
          )}
          {checkpoints.map((cp, i) => (
            <Marker
              key={cp.id}
              position={[parseFloat(cp.lat), parseFloat(cp.lng)]}
              icon={getCheckpointIcon(i, checkpoints.length, false)}
            >
              <Tooltip direction="top" opacity={1} permanent>
                #{cp.number} - {cp.name}
              </Tooltip>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* ✅ QR Code Table */}
      <div style={{ marginTop: "40px" }}>
        <button
          onClick={() => setShowQRTable(!showQRTable)}
          style={{
            padding: "10px 15px",
            backgroundColor: "#4CAF50",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          {showQRTable ? "Hide QR Table" : "📋 Show All QR Codes"}
        </button>

        {showQRTable && (
          <div style={{ marginTop: "20px", overflowX: "auto" }}>
            <table border="1" cellPadding="6" width="100%">
              <thead style={{ background: "#f0f0f0" }}>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Number</th>
                  <th>Lat</th>
                  <th>Lng</th>
                  <th>QR Code</th>
                  <th>Download</th>
                </tr>
              </thead>
              <tbody>
                {checkpoints.map((cp) => (
                  <tr key={cp.id} align="center">
                    <td>{cp.id}</td>
                    <td>{cp.name}</td>
                    <td>{cp.number}</td>
                    <td>{cp.lat}</td>
                    <td>{cp.lng}</td>
                    <td>
                      {cp.qr_path ? (
                        <img
                          src={`http://127.0.0.1:8000${cp.qr_path}`}
                          alt="QR"
                          width={80}
                        />
                      ) : (
                        "No QR"
                      )}
                    </td>
                    <td>
                      {cp.qr_path && (
                        <button
                          onClick={() => {
                            const link = document.createElement("a");
                            link.href = `http://127.0.0.1:8000${cp.qr_path}`;
                            link.download = `${cp.name}_checkpoint.png`;
                            link.click();
                          }}
                        >
                          ⬇ Download
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
