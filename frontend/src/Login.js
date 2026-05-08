import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  const handleLogin = async () => {

    try {

      const res = await fetch("http://localhost:5000/login", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await res.json();

      console.log("Login Response:", data);

      if (!res.ok) {
        alert(data.message || "Login failed");
        return;
      }

      alert("Login Successful");

      localStorage.clear();

      localStorage.setItem("user_id", data.user_id);
      localStorage.setItem("role", data.role);

      console.log("Stored Role:", localStorage.getItem("role"));

      // Admin Login
      if (data.role === "admin") {
        window.location.href = "/admin";
        return;
      }

      // User Login
      const userRes = await fetch(
        `http://localhost:5000/user/${data.user_id}`
      );

      const userData = await userRes.json();

      const isProfileIncomplete =
        !userData?.age ||
        !userData?.occupation ||
        !userData?.tax_regime;

      if (isProfileIncomplete) {
        window.location.href = "/profile";
      } else {
        window.location.href = "/dashboard";
      }

    } catch (err) {

      console.log("Error:", err);
      alert("Something went wrong");

    }
  };

  return (

    <div className="login-page">

      <div className="login-card">

        <h1 className="login-title">TaxMind</h1>

        <p className="login-subtitle">
          AI Intelligent Tax Management System
        </p>

        <h2>Login</h2>

        <input
          type="email"
          placeholder="Enter Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="login-input"
        />

        <input
          type="password"
          placeholder="Enter Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="login-input"
        />

        <button
          onClick={handleLogin}
          className="login-btn"
        >
          Login
        </button>

        <button
          onClick={() => navigate("/")}
          className="back-btn"
        >
          ⬅ Back to Home
        </button>

      </div>

    </div>
  );
}

export default Login;