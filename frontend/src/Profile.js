import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Profile.css";

function Profile() {

  const [age, setAge] = useState("");
  const [occupation, setOccupation] = useState("");
  const [taxRegime, setTaxRegime] = useState("old");

  const navigate = useNavigate();

  const user_id = localStorage.getItem("user_id");

  useEffect(() => {

    const role = localStorage.getItem("role");

    console.log("Profile Page Role:", role);

    // Block Admin
    if (role === "admin") {
      navigate("/admin", { replace: true });
      return;
    }

    // Protect Route
    if (!user_id) {
      navigate("/login", { replace: true });
    }

  }, [user_id, navigate]);

  const handleSave = async () => {

    if (!age || !occupation) {
      alert("Fill all fields");
      return;
    }

    try {

      const res = await fetch(
        "http://localhost:5000/update-profile",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            user_id,
            age,
            occupation,
            tax_regime: taxRegime,
          }),
        }
      );

      const data = await res.json();

      console.log("Profile:", data);

      if (res.ok) {

        alert("Profile Saved");

        navigate("/dashboard");

      } else {

        alert(data.message);

      }

    } catch (err) {

      console.log(err);
      alert("Something went wrong");

    }
  };

  return (

    <div className="profile-page">

      <div className="profile-card">

        <h1 className="profile-title">
          TaxMind
        </h1>

        <p className="profile-subtitle">
          Complete Your Profile
        </p>

        <input
          type="number"
          placeholder="Enter Age"
          value={age}
          onChange={(e) => setAge(e.target.value)}
          className="profile-input"
        />

        <input
          type="text"
          placeholder="Enter Occupation"
          value={occupation}
          onChange={(e) => setOccupation(e.target.value)}
          className="profile-input"
        />

        <select
          value={taxRegime}
          onChange={(e) => setTaxRegime(e.target.value)}
          className="profile-select"
        >
          <option value="old">Old Regime</option>
          <option value="new">New Regime</option>
        </select>

        <button
          onClick={handleSave}
          className="profile-btn"
        >
          Save Profile
        </button>

      </div>

    </div>
  );
}

export default Profile;