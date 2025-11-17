import React, { useEffect, useState } from "react";
import ScanQR from "../component/ScanQR";
import MapView from "../component/MapView";

export default function GuardApp() {
  const [patrolPoints, setPatrolPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [guardName, setGuardName] = useState("");
  const [guardId, setGuardId] = useState(null);

  // Decode JWT
  const decodeJWT = (token) => {
    try {
      const base64Url = token.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      return JSON.parse(jsonPayload);
    } catch (e) {
      console.error("JWT Decode Error:", e);
      return null;
    }
  };

  // Load guard info & assigned route
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login again!");
      window.location.href = "/login";
      return;
    }

    const decoded = decodeJWT(token);
    if (!decoded?.id) {
      alert("Invalid session. Please login again.");
      localStorage.removeItem("token");
      window.location.href = "/login";
      return;
    }

    setGuardName(decoded.name || "Guard");
    setGuardId(decoded.id);

    const fetchAssignedRoute = async () => {
      try {
        const res = await fetch(
          `http://127.0.0.1:8000/api/assignments/guard/${decoded.id}`
        );
        const data = await res.json();

        if (res.ok && data?.route?.checkpoints?.length > 0) {
          const points = data.route.checkpoints.map((cp) => ({
            lat: cp.checkpoint.lat,
            lng: cp.checkpoint.lng,
            location_name: cp.checkpoint.name,
          }));
          setPatrolPoints(points);
          setError(null);
        } else {
          setError("No assigned route found for today.");
        }
      } catch (err) {
        console.error("Error fetching route:", err);
        setError("Unable to load route. Try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchAssignedRoute();
    const interval = setInterval(fetchAssignedRoute, 30000); // auto refresh
    return () => clearInterval(interval);
  }, []);

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-screen bg-blue-50 text-blue-800 text-lg font-semibold">
        ⏳ Loading your assigned route...
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-red-50 text-red-600">
        <h2 className="text-2xl font-bold mb-2">⚠️ Error</h2>
        <p className="text-lg">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg shadow"
        >
          Retry
        </button>
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-100 flex flex-col items-center p-6">
      <div className="w-full max-w-5xl bg-white shadow-2xl rounded-2xl p-8 border border-blue-100">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-blue-700 flex items-center gap-2">
            🛡️ Welcome, {guardName}
          </h1>
          <button
            onClick={() => {
              localStorage.removeItem("token");
              window.location.href = "/login";
            }}
            className="bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-5 rounded-lg shadow transition"
          >
            Logout
          </button>
        </div>

        {/* Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* QR Scanner */}
          <div className="p-6 bg-gradient-to-br from-blue-50 to-white rounded-xl border border-blue-200 shadow-inner flex flex-col items-center justify-center">
            <h2 className="text-2xl font-semibold text-blue-700 mb-3">
              📷 QR Code Scanner
            </h2>
            <p className="text-gray-600 text-center mb-4">
              Scan assigned checkpoint QR codes to log patrol progress.
            </p>
            <ScanQR guardId={guardId} />
          </div>

          {/* Map */}
          <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 shadow-inner">
            <h2 className="text-2xl font-semibold text-blue-700 mb-3">
              🗺️ Your Patrol Route
            </h2>
            <p className="text-gray-600 text-center mb-4">
              Here’s your assigned patrol route with checkpoints.
            </p>
            <MapView points={patrolPoints} />
          </div>
        </div>
      </div>

      <footer className="mt-10 text-gray-500 text-sm">
        © {new Date().getFullYear()} <b>Guard Patrol System</b> | Stay Vigilant 🕵️‍♂️
      </footer>
    </div>
  );
}
