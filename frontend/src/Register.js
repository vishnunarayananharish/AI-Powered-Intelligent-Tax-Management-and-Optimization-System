import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Register.css";

function Register() {

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

  const handleRegister = async () => {

    if (!name || !email || !password) {
      alert("Please fill all fields");
      return;
    }

    try {

      const res = await fetch("http://localhost:5000/register", {

        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          name,
          email,
          password,
        }),

      });

      const data = await res.json();

      console.log("Register Response:", data);

      if (res.ok) {

        alert("Registration Successful");

        setName("");
        setEmail("");
        setPassword("");

        navigate("/login");

      } else {

        alert(data.message || "Registration failed");

      }

    } catch (err) {

      console.log("Error:", err);
      alert("Server Error");

    }
  };

  return (

    <div className="register-page">

      <div className="register-card">

        <h1 className="register-title">TaxMind</h1>

        <p className="register-subtitle">
          AI Intelligent Tax Management System
        </p>

        <h2>Create Account</h2>

        <input
          type="text"
          placeholder="Enter Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="register-input"
        />

        <input
          type="email"
          placeholder="Enter Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="register-input"
        />

        <input
          type="password"
          placeholder="Enter Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="register-input"
        />

        <button
          onClick={handleRegister}
          className="register-btn"
        >
          Register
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

export default Register;