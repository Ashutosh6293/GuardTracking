import React, { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

// Custom icons
const icons = {
  start: new L.Icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png",
    shadowUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  }),
  end: new L.Icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
    shadowUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  }),
  visited: new L.Icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
    shadowUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  }),
  current: new L.Icon({
    iconUrl:
      "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png",
    shadowUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
  }),
};

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 0) {
      const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [points, map]);
  return null;
}

export default function MapView({ points = [] }) {
  const [guardLocation, setGuardLocation] = useState(null);
  const [visited, setVisited] = useState([]);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported");
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setGuardLocation({ lat: latitude, lng: longitude });

        // Auto mark checkpoint as visited if within 30m radius
        points.forEach((p, index) => {
          const dist = getDistanceFromLatLonInM(
            latitude,
            longitude,
            p.lat,
            p.lng
          );
          if (dist < 5 && !visited.includes(index)) {
            setVisited((prev) => [...prev, index]);
          }
        });
      },
      (err) => console.error("GPS error:", err),
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [points, visited]);

  // check if route completed
  useEffect(() => {
    if (points.length > 0 && visited.length === points.length) {
      setCompleted(true);
    }
  }, [visited, points]);

  const getDistanceFromLatLonInM = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  return (
    <div
      style={{
        height: "450px",
        width: "100%",
        borderRadius: "12px",
        overflow: "hidden",
        boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
        position: "relative",
      }}
    >
      {completed && (
        <div
          style={{
            position: "absolute",
            top: "10px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(0, 255, 0, 0.9)",
            padding: "10px 20px",
            borderRadius: "8px",
            fontWeight: "bold",
            color: "#000",
            zIndex: 999,
          }}
        >
          🎉 Thank You! You have completed all checkpoints!
        </div>
      )}

      <MapContainer
        center={[points[0]?.lat || 28.61, points[0]?.lng || 77.20]}
        zoom={14}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        {/* Draw patrol route line */}
        {points.length > 1 && (
          <Polyline
            positions={points.map((p) => [p.lat, p.lng])}
            color="orange"
            weight={4}
          />
        )}

        {/* Checkpoints */}
        {points.map((p, i) => {
          let icon =
            i === 0
              ? icons.start
              : i === points.length - 1
              ? icons.end
              : visited.includes(i)
              ? icons.visited
              : icons.current;

          return (
            <Marker key={i} position={[p.lat, p.lng]} icon={icon}>
              <Popup>
                <b>{p.location_name || `Checkpoint ${i + 1}`}</b>
                <br />
                Lat: {p.lat}, Lng: {p.lng}
              </Popup>
            </Marker>
          );
        })}

        {/* Live Guard Marker */}
        {guardLocation && (
          <Marker position={[guardLocation.lat, guardLocation.lng]} icon={icons.current}>
            <Popup>
              🧍 You are here <br />
              Lat: {guardLocation.lat.toFixed(6)} <br />
              Lng: {guardLocation.lng.toFixed(6)}
            </Popup>
          </Marker>
        )}

        <FitBounds points={points} />
      </MapContainer>
    </div>
  );
}




