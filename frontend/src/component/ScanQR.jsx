// src/component/ScanQR.jsx

import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

const ScanQR = ({ guardId }) => {
  const [message, setMessage] = useState("📡 Ready to scan...");
  const [scanning, setScanning] = useState(false);
  const html5QrcodeRef = useRef(null);
  const lastScanTimeRef = useRef(0);

  const getCurrentPosition = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) reject("Geolocation not supported");
      else
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
        });
    });

  const onScanSuccess = async (decodedText) => {
    const now = Date.now();
    if (now - lastScanTimeRef.current < 2000) return;
    lastScanTimeRef.current = now;

    setMessage("🔄 Scanned! Processing...");

    // ✅ QR text = checkpoint number (string)
    const cleaned = decodedText.trim();
    const checkpointNumber = parseInt(cleaned, 10);

    if (isNaN(checkpointNumber)) {
      console.error("Invalid QR content:", decodedText);
      setMessage("❌ QR code invalid (not a number)");
      return;
    }

    try {
      const pos = await getCurrentPosition();
      const gps_lat = pos.coords.latitude;
      const gps_lng = pos.coords.longitude;

      const response = await fetch("http://127.0.0.1:8000/api/patrol/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guard_id: guardId,
          gps_lat,
          gps_lng,
          checkpoint_number: checkpointNumber, // 👉 yaha number ja raha hai
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Scan failed");

      setMessage(
        `✅ ${data.message} | Distance: ${data.distance_m}m | Order: ${data.order}`
      );
    } catch (err) {
      console.error("API error:", err);
      setMessage(`❌ ${err.message || "API request failed"}`);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const startScanner = async () => {
      try {
        const config = { fps: 10, qrbox: 250 };
        html5QrcodeRef.current = new Html5Qrcode("reader");

        setScanning(true);
        await html5QrcodeRef.current.start(
          { facingMode: "environment" },
          config,
          onScanSuccess
        );
      } catch (err) {
        console.error("Camera failed:", err);
        if (isMounted)
          setMessage("🚫 Unable to access camera. Please allow permissions.");
        setScanning(false);
      }
    };

    startScanner();

    return async () => {
      isMounted = false;
      setScanning(false);
      if (html5QrcodeRef.current) {
        try {
          const state = html5QrcodeRef.current.getState?.();
          if (state === 2) await html5QrcodeRef.current.stop();
        } catch (err) {
          console.warn("Stop failed:", err);
        } finally {
          html5QrcodeRef.current.clear();
        }
      }
    };
  }, [guardId]);

  return (
    <div style={{ textAlign: "center", padding: "20px" }}>
      <h2>📷 QR Code Scanner</h2>
      <p style={{ fontWeight: "bold", color: "#555" }}>{message}</p>
      <div
        id="reader"
        style={{
          width: "100%",
          maxWidth: "400px",
          height: "400px",
          margin: "0 auto",
          borderRadius: "12px",
          overflow: "hidden",
          border: "2px solid #ccc",
        }}
      />
      {!scanning && (
        <p style={{ color: "red", marginTop: "10px" }}>
          ❗ Camera not active — refresh to try again.
        </p>
      )}
    </div>
  );
};

export default ScanQR;
