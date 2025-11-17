// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import "../style.css";

// export default function Login() {
//   const [phone, setPhone] = useState("");
//   const [password, setPassword] = useState("");
//   const [loading, setLoading] = useState(false);
//   const navigate = useNavigate();

//   const decodeJWT = (token) => {
//     try {
//       const base64Url = token.split(".")[1];
//       const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
//       const jsonPayload = decodeURIComponent(
//         atob(base64)
//           .split("")
//           .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
//           .join("")
//       );
//       return JSON.parse(jsonPayload);
//     } catch (e) {
//       return null;
//     }
//   };

//   const handleLogin = async (e) => {
//     e.preventDefault();
//     setLoading(true);

//     try {
//       const formData = new URLSearchParams();
//       formData.append("username", phone);
//       formData.append("password", password);

//       const res = await fetch("http://127.0.0.1:8000/api/auth/token", {
//         method: "POST",
//         headers: { "Content-Type": "application/x-www-form-urlencoded" },
//         body: formData,
//       });

//       const data = await res.json();

//       if (res.ok) {
//         alert("Login successful!");
//         localStorage.setItem("token", data.access_token);

//         const decoded = decodeJWT(data.access_token);
//         console.log("Decoded Token:", decoded);

//         // Check role and redirect
//         if (decoded?.role === "admin") {
//           navigate("/admin");
//         } else if (decoded?.role === "guard") {
//           navigate("/guard");
//         } else {
//           navigate("/"); // fallback
//         }
//       } else {
//         alert(data.detail || "Invalid credentials");
//       }
//     } catch (error) {
//       alert("Server error: " + error.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="login-container">
//       <h2>Guard/Admin Login</h2>
//       <form onSubmit={handleLogin}>
//         <input
//           type="text"
//           placeholder="Phone Number"
//           value={phone}
//           onChange={(e) => setPhone(e.target.value)}
//           required
//         />
//         <input
//           type="password"
//           placeholder="Password"
//           value={password}
//           onChange={(e) => setPassword(e.target.value)}
//           required
//         />
//         <button type="submit" disabled={loading}>
//           {loading ? "Logging in..." : "Login"}
//         </button>
//       </form>
//       <p>
//         Don’t have an account?{" "}
//         <span
//           style={{ color: "#007bff", cursor: "pointer" }}
//           onClick={() => navigate("/register")}
//         >
//           Register here
//         </span>
//       </p>
//     </div>
//   );
// }



import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../style.css";

export default function Login() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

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
      return null;
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new URLSearchParams();
      formData.append("username", phone);
      formData.append("password", password);

      const res = await fetch("http://127.0.0.1:8000/api/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        alert("✅ Login successful!");
        localStorage.setItem("token", data.access_token);

        const decoded = decodeJWT(data.access_token);
        console.log("Decoded Token:", decoded);

        if (!decoded) {
          alert("Invalid token received!");
          return;
        }

        // ✅ Save user details for later access
        localStorage.setItem("user_id", decoded.id);
        localStorage.setItem("role", decoded.role);
        localStorage.setItem("name", decoded.name || "");

        // ✅ Redirect based on role
        if (decoded.role === "admin") {
          navigate("/admin");
        } else if (decoded.role === "guard") {
          navigate("/guardapp"); // ensure this matches your guard route
        } else {
          navigate("/");
        }
      } else {
        alert(data.detail || "Invalid credentials");
      }
    } catch (error) {
      alert("Server error: " + error.message);
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="login-container">
      <h2>Guard/Admin Login</h2>
      <form onSubmit={handleLogin}>
        <input
          type="text"
          placeholder="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
      <p>
        Don’t have an account?{" "}
        <span
          style={{ color: "#007bff", cursor: "pointer" }}
          onClick={() => navigate("/register")}
        >
          Register here
        </span>
      </p>
    </div>
  );
}
