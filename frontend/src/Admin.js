import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Admin.css";


function Admin() {
  const [rules, setRules] = useState([]);
  
  const [activeTab, setActiveTab] = useState("dashboard");
  const navigate = useNavigate();
  const [form, setForm] = useState({
    regime: "old",
    min: "",
    max: "",
    rate: "",
    baseTax: ""
  });
  const [editingRule, setEditingRule] = useState(null);
  const loadRules = async () => {
    const res = await fetch("http://localhost:5000/admin/tax-rule");
    const data = await res.json();
    setRules(data);
  };

  useEffect(() => {
    loadRules();
  }, []);

  //  Add Rule
  const addRule = async () => {
    await fetch("http://localhost:5000/admin/tax-rule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        min: Number(form.min),
        max: Number(form.max),
        rate: Number(form.rate),
        baseTax: Number(form.baseTax)
      })
    });

    alert("Rule added");
    setForm({ regime: "old", min: "", max: "", rate: "", baseTax: "" });
    loadRules();
  };

  //  Delete
  const deleteRule = async (id) => {
    await fetch(`http://localhost:5000/admin/tax-rule/${id}`, {
      method: "DELETE"
    });
    loadRules();
  };
  //update rule
  const updateRule = async () => {
  await fetch(`http://localhost:5000/admin/tax-rule/${editingRule._id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      regime: editingRule.regime,
      min: Number(editingRule.min),
      max: Number(editingRule.max),
      rate: Number(editingRule.rate),
      baseTax: Number(editingRule.baseTax),
    }),
  });

  alert("Rule updated");

  setEditingRule(null);
  loadRules();
};
    return (
<div className="admin-container">
  <div className="admin-sidebar">
    <h3>Admin Panel</h3>
    <button onClick={() => setActiveTab("dashboard")}>Dashboard</button>
    <button onClick={() => setActiveTab("rules")}>Tax Rules</button>
    <button onClick={() => { localStorage.clear(); window.location.href = "/login"; }}>
      Logout
    </button>
  </div>

        {/* 🔹 MAIN CONTENT */}
        <div className="admin-main">

        {activeTab === "dashboard" && (

            <div className="admin-card admin-dashboard-center">

            <h2>
                Welcome to Admin Dashboard
            </h2>

            <p>
                Manage tax rules, monitor system analytics,
                and control application settings from one place.
            </p>

            </div>

        )}
        {activeTab === "rules" && (
            <div>

            <h2>Tax Rules</h2>

            {/*  ADD FORM */}
            <div style={{ marginBottom: "20px" }}>
                <select
                value={form.regime}
                onChange={(e) =>
                    setForm({ ...form, regime: e.target.value })
                }
                >
                <option value="old">Old</option>
                <option value="new">New</option>
                </select>

                <input
                placeholder="Min"
                value={form.min}
                onChange={(e) =>
                    setForm({ ...form, min: e.target.value })
                }
                />

                <input
                placeholder="Max"
                value={form.max}
                onChange={(e) =>
                    setForm({ ...form, max: e.target.value })
                }
                />

                <input
                placeholder="Rate (%)"
                value={form.rate}
                onChange={(e) =>
                    setForm({ ...form, rate: e.target.value })
                }
                />

                <input
                placeholder="Base Tax"
                value={form.baseTax}
                onChange={(e) =>
                    setForm({ ...form, baseTax: e.target.value })
                }
                />

                <button onClick={addRule}>Add Rule</button>
            </div>

            {/*  TABLE */}
            <table border="1" cellPadding="10">
                <thead>
                <tr>
                    <th>Regime</th>
                    <th>Min</th>
                    <th>Max</th>
                    <th>Rate</th>
                    <th>Base</th>
                    <th>Action</th>
                </tr>
                </thead>
                <tbody>
                {rules.map((r) => (
                    <tr key={r._id}>
                    <td>{r.regime}</td>
                    <td>{r.min}</td>
                    <td>{r.max}</td>
                    <td>{r.rate}%</td>
                    <td>{r.baseTax}</td>
                    <td>
                        <button onClick={() => setEditingRule(r)}>Edit</button>
                        <button onClick={() => deleteRule(r._id)}>Delete</button>
                    </td>
                    </tr>
                ))}
                </tbody>
            </table>

            {/*  EDIT FORM */}
            {editingRule && (
                <div style={{ marginTop: "20px", border: "1px solid gray", padding: "15px" }}>
                <h3>Edit Rule</h3>

                <input
                    value={editingRule.min}
                    onChange={(e) =>
                    setEditingRule({ ...editingRule, min: e.target.value })
                    }
                />

                <input
                    value={editingRule.max}
                    onChange={(e) =>
                    setEditingRule({ ...editingRule, max: e.target.value })
                    }
                />

                <input
                    value={editingRule.rate}
                    onChange={(e) =>
                    setEditingRule({ ...editingRule, rate: e.target.value })
                    }
                />

                <input
                    value={editingRule.baseTax}
                    onChange={(e) =>
                    setEditingRule({ ...editingRule, baseTax: e.target.value })
                    }
                />

                <br /><br />

                <button onClick={updateRule}>Update</button>
                <button onClick={() => setEditingRule(null)}>Cancel</button>
                </div>
            )}

            </div>
        )}

        </div>
    </div>
    );
}

export default Admin;