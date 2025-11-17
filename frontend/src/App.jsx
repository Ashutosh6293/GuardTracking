import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./component/Login.jsx";
import Register from "./component/Register.jsx";
import GuardApp from "./pages/GuardApp.jsx";
import "leaflet/dist/leaflet.css";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route → Register page */}
        <Route path="/" element={<Register />} />

        {/* Login route */}
        <Route path="/login" element={<Login />} />

        {/* Guard App */}
        <Route path="/guardapp" element={<GuardApp />} />

        {/* Admin Dashboard */}
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
