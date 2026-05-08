import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

function Dashboard() {
  const [activeTab, setActiveTab] = useState("tax");
  const [taxData, setTaxData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [incomeList, setIncomeList] = useState([]);
  const [expenseList, setExpenseList] = useState([]);
  const [records, setRecords] = useState([]);
  const [editingRecord, setEditingRecord] = useState(null);
  const [rules, setRules] = useState([]);
  const [file, setFile] = useState(null);
  const [uploadResult, setUploadResult] = useState(null);
  const [chat, setChat] = useState([]);
  const [message, setMessage] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const user_id = localStorage.getItem("user_id");

  // CENTRAL DATA LOADER - for complete ui updation
  const loadData = () => {
    fetch(`http://localhost:5000/calculate-tax/${user_id}`)
      .then(res => res.json())
      .then(data => setTaxData(data));

    fetch(`http://localhost:5000/recommend/${user_id}`)
      .then(res => res.json())
      .then(data => setRecommendations(data.suggestions || []));

    fetch(`http://localhost:5000/predict-tax/${user_id}`)
      .then(res => res.json())
      .then(data => setPrediction(data));

    fetch(`http://localhost:5000/anomaly/${user_id}`)
      .then(res => res.json())
      .then(data => setAnomalies(data.anomalies || []));

    fetch(`http://localhost:5000/user/${user_id}`)
      .then(res => res.json())
      .then(data => setUser(data));

    fetch(`http://localhost:5000/income/${user_id}`)
      .then(res => res.json())
      .then(data => setIncomeList(data));

    fetch(`http://localhost:5000/expense/${user_id}`)
      .then(res => res.json())
      .then(data => setExpenseList(data));

    fetch(`http://localhost:5000/records/${user_id}`)
      .then(res => res.json())
      .then(data => setRecords(data));

    fetch("http://localhost:5000/admin/tax-rule")
      .then(res => res.json())
      .then(data => setRules(data));
  };

  // ✅ LOAD ON PAGE
  useEffect(() => {
    if (!user_id) {
      navigate("/login");
      return;
    }

    loadData();
  }, [user_id, navigate]);

  //  Add Income - 1
  const addIncome = async () => {
    if (!amount || !category || !date) {
      alert("Fill all fields");
      return;
    }

    const payload = {
      user_id,
      source: category,
      amount: Number(amount),
      date
    };

    console.log("STEP 1: Sending request");

    try {
      const res = await fetch("http://localhost:5000/income", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      console.log("STEP 2: Response received");

      const data = await res.json();
      console.log("STEP 3: Parsed JSON", data);

      alert("Income added");

      setAmount("");
      setCategory("");
      setDate("");

      loadData();

    } catch (err) {
      console.log("ERROR OCCURRED:", err);
    }
  };

  //  Add Expense - 2
  const addExpense = async () => {
    if (!amount || !category || !date) {
      alert("Fill all fields");
      return;
    }

    const payload = {
      user_id,
      category,
      amount: Number(amount),
      date
    };

    console.log("STEP 1: Sending Expense:", payload);

    try {
      const res = await fetch("http://localhost:5000/expense", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      console.log("STEP 2: Response received");

      const data = await res.json();
      console.log("STEP 3: Backend response:", data);

      alert("Expense added");

      setAmount("");
      setCategory("");
      setDate("");

      loadData();          //  refresh UI
      setActiveTab("tax"); //  go back to summary

    } catch (err) {
      console.log("ERROR:", err);
    }
  };
  //delete record - 3
  const deleteRecord = async (record) => {
    await fetch(`http://localhost:5000/delete/${record._id}`, {
      method: "DELETE",
    });

    alert("Deleted");

    loadData(); 
  };

  //update record - 4
  const updateRecord = async () => {
    await fetch(`http://localhost:5000/update/${editingRecord._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(editingRecord),
    });

    alert("Updated");

    setEditingRecord(null);
    loadData();
  };

  // chatbot - 5
  const sendMessage = async () => {
    if (!message) return;

    const newChat = [...chat, { sender: "user", text: message }];
    setChat(newChat);

    try {
      const res = await fetch("http://localhost:5000/chatbot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",   //  MUST
        },
        body: JSON.stringify({ message }),
      });

      const data = await res.json();

      console.log("Chatbot Response:", data);

      setChat([
        ...newChat,
        { sender: "bot", text: data.reply || "No response" }
      ]);

      setMessage("");

    } catch (err) {
      console.log("Error:", err);
    }
  };

  // document upload - 6
  const handleUpload = async () => {
      if (!file) {
        alert("Please select a file first");
        return;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("user_id", user_id);

      try {
        const res = await fetch("http://localhost:5000/upload-document", {
          method: "POST",
          body: formData
        });

        const data = await res.json();

        console.log("Upload Response:", data);
        
        console.log("DATE FROM BACKEND:", data.date);

        //  SET RESULT FIRST
        setUploadResult(data);

        //  WAIT → then refresh
        setTimeout(() => {
          loadData();
        }, 300);

        //  HANDLE SUCCESS / FAILURE
        if (data.type === "income" || data.type === "expense") {
          alert(`Saved as ${data.type} ✔`);
        } else {
          alert("Could not detect income/expense ❌");
        }

      } catch (err) {
        console.log("Upload Error:", err);
        alert("Upload failed ❌");
      }
  };



  return (
  <div className="dashboard-container">
    <div className="sidebar">
        <h3>Dashboard</h3>

          <button onClick={() => setActiveTab("tax")}>Tax</button>

          <button onClick={() => setActiveTab("income")}>
            Add Income
          </button>

          <button onClick={() => setActiveTab("expense")}>
            Add Expense
          </button>

          <button onClick={() => setActiveTab("upload")}>
            Upload Docs
          </button>

          <button onClick={() => setActiveTab("records")}>
            Summary Records
          </button>

          <button onClick={() => setActiveTab("rules")}>
            Tax Rules
          </button>

          <button onClick={() => setActiveTab("ai")}>
            AI Recommendations
          </button>

          <button onClick={() => setActiveTab("prediction")}>
            Prediction
          </button>

          <button onClick={() => setActiveTab("anomaly")}>
            Anomaly
          </button>

          <button onClick={() => setActiveTab("chatbot")}>
            Chatbot
          </button>

          <button
            onClick={() => {
              localStorage.removeItem("user_id");
              navigate("/login");
            }}
          >
            Logout
          </button>

      </div>

      {/*  MAIN CONTENT */}
      <div className="main-content">

        {/* 🔹 TOP RIGHT USER NAME */}
        <div className="top-bar">

          {user && (
            <div className="user-badge">
              {user.name}
            </div>
          )}

        </div>
      {/* Rendering Layer */}   

      {/*  TAX -1  */}
      
      {activeTab === "tax" && taxData && (

        <div className="dashboard-home">

          <h1 className="welcome-title">
            Welcome, {user?.name}
          </h1>

          <p className="welcome-subtitle">
            AI Intelligent Tax Management Dashboard
          </p>

          {/* TOP CARDS */}

          <div className="stats-grid">

            <div className="stats-card">
              <h3>Total Income</h3>
              <p>₹ {taxData.totalIncome}</p>
            </div>

            <div className="stats-card">
              <h3>Total Expense</h3>
              <p>₹ {taxData.totalExpense}</p>
            </div>

            <div className="stats-card">
              <h3>Taxable Income</h3>
              <p>₹ {taxData.taxableIncome}</p>
            </div>

            <div className="stats-card">
              <h3>Recommended Regime</h3>
              <p>{taxData.best?.toUpperCase()}</p>
            </div>

          </div>

          {/* TAX COMPARISON */}

          <div className="dashboard-section">

            <h2>Tax Comparison</h2>

            <div className="compare-grid">

              <div className="compare-card">
                <h3>Old Regime Tax</h3>
                <p>₹ {taxData.taxOld}</p>
              </div>

              <div className="compare-card">
                <h3>New Regime Tax</h3>
                <p>₹ {taxData.taxNew}</p>
              </div>

            </div>

          </div>

          {/* APPLIED SLABS */}

          <div className="dashboard-section slabs-section">

            <h2>Applied Tax Slabs</h2>

            <div className="compare-grid">

              <div className="compare-card">
                <h3>Old Regime</h3>

                <p className="slab-text">
                  ₹ {taxData?.slabOld?.min}
                  {" "} - {" "}
                  ₹ {taxData?.slabOld?.max}
                </p>

                <span className="slab-rate">
                  {taxData?.slabOld?.rate}%
                </span>
              </div>

              <div className="compare-card">
                <h3>New Regime</h3>

                <p className="slab-text">
                  ₹ {taxData?.slabNew?.min}
                  {" "} - {" "}
                  ₹ {taxData?.slabNew?.max}
                </p>

                <span className="slab-rate">
                  {taxData?.slabNew?.rate}%
                </span>
              </div>

            </div>

          </div>

        </div>
      )}

      {/*  Tax Rules -2  */}
      {activeTab === "rules" && (
        <div>
          <h2>Tax Rules</h2>
            <table border="1" cellPadding="10">
              <thead>
                <tr>
                    <th>Regime</th>
                      <th>Min</th>
                        <th>Max</th>
                        <th>Rate</th>
                        <th>Base Tax</th>
                      </tr>
                    </thead>

                    <tbody>
                      {rules.map((r, index) => (
                        <tr key={index}>
                          <td>{r.regime}</td>
                          <td>{r.min}</td>
                          <td>{r.max}</td>
                          <td>{r.rate}%</td>
                          <td>{r.baseTax}</td>
                        </tr>
                      ))}
                    </tbody>
            </table>
        </div>
      )}
        
      {/*ai recommendation - 3 */}
      {activeTab === "ai" && (
        <div>
          <h2>AI Recommendations</h2>

          {recommendations.length > 0 ? (
            recommendations.map((r, i) => <p key={i}>👉 {r}</p>)
          ) : (
            <p>No recommendations</p>
          )}
        </div>
      )}

      {/*future prediction - 4*/}
      {activeTab === "prediction" && (
        <div>
          <h2>Future Tax Prediction</h2>
            {prediction ? (
              <div>
                <h3>📊 Prediction Model: {prediction.model}</h3>

                <p>Last Year Tax: ₹{prediction.lastTax}</p>
                <p>Predicted Next Year Tax: ₹{prediction.predictedTax}</p>

                <hr />

                <p>📈 Trend (Slope): {prediction.slope}</p>
                <p>📊 Base (Intercept): {prediction.intercept}</p>

                <p>📌 Data Points Used: {prediction.dataPoints}</p>

                {prediction.warning && (
                  <p style={{ color: "red" }}>
                    ⚠ {prediction.warning}
                  </p>
                )}
              </div>
            ) : (
              <p>No prediction data</p>
            )}
        </div>
      )}


      {/*anomaly detection - 5*/}
      {activeTab === "anomaly" && (
        <div>
          <h2>Anomaly Detection</h2>

          {anomalies.length > 0 ? (
            anomalies.map((a, i) => (
              <p key={i}>⚠ {a.category}: ₹{a.amount}</p>
            ))
          ) : (
            <p>No anomalies detected</p>
          )}
        </div>
      )}

      {/*document Upload - 6*/}

      {activeTab === "upload" && (
        <div>
          <h2>Upload Document</h2>

          <input type="file" onChange={(e) => setFile(e.target.files[0])} />

          <br /><br />

          <button onClick={handleUpload}>Upload & Extract</button>
            {uploadResult && (
              <div>
                <p><b>Detected Type:</b> {uploadResult.type}</p>
                <p><b>Amount:</b> ₹{uploadResult.amount}</p>

                <p>
                  <b>Source:</b>{" "}
                  {uploadResult.source?.split("Amount")[0]}
                </p>

                <p><b>Category:</b> {uploadResult.category}</p>

                {/*  ADD DATE (FORMATTED) */}
                <p>
                  <b>Date:</b>{" "}
                  {uploadResult.date
                    ? new Date(uploadResult.date).toLocaleDateString("en-GB")
                    : "N/A"}
                </p>
              </div>
            )}
        </div>
      )}        

      {/*chatbot - 7*/}

      {activeTab === "chatbot" && (
        <div>
          <h2>AI Tax Assistant</h2>

          <div style={{
            border: "1px solid gray",
            height: "300px",
            overflowY: "auto",
            padding: "10px",
            marginBottom: "10px"
          }}>
            {chat.map((c, i) => (
              <p key={i}>
                <b>{c.sender === "user" ? "You" : "Bot"}:</b> {c.text}
              </p>
            ))}
          </div>

          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about tax..."
          />

          <button onClick={sendMessage}>Send</button>
        </div>
      )}

      {/*  ADD INCOME - 8 */}
      {activeTab === "income" && (
        <div className="card">
          <h2>Add Income</h2>

          <input
            type="text"
            placeholder="Income Source"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />

          <input
            type="number"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <button className="action" onClick={addIncome}>
            Add Income
          </button>
        </div>
      )}

      {/* ADD EXPENSE - 9 */}
      {activeTab === "expense" && (
        <div className="card">
          <h2>Add Expense</h2>

          <input
            type="text"
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />

          <input
            type="number"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <button className="action" onClick={addExpense}>
            Add Expense
          </button>
        </div>
      )}

      {/*get summary of taxes-10*/}
      {activeTab === "summary" && (
        <div>
          <h2>Income / Expense Summary</h2>

          {/* TOTALS */}
          <p>
            Total Income: ₹
            {incomeList.reduce((sum, i) => sum + i.amount, 0)}
          </p>

          <p>
            Total Expense: ₹
            {expenseList.reduce((sum, e) => sum + e.amount, 0)}
          </p>

          <hr />

          {/* SIMPLE BAR VIEW */}
          <h3>Breakdown</h3>

          <div style={{ marginTop: "20px" }}>
            <div style={{
              background: "green",
              height: "20px",
              width: `${incomeList.reduce((s,i)=>s+i.amount,0)/1000}px`
            }}>
              Income
            </div>

            <br />

            <div style={{
              background: "red",
              height: "20px",
              width: `${expenseList.reduce((s,e)=>s+e.amount,0)/1000}px`
            }}>
              Expense
            </div>
          </div>
        </div>
      )}    

      {/*Tax record summary - 11*/}
      {activeTab === "records" && (
        <div>
          <h2>All Transactions</h2>

          <table border="1" cellPadding="10">
            <thead>
              <tr>
                <th>Type</th>
                <th>Category / Source</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>

          <tbody>
            {records.map((r) => (
              <tr key={r._id}>
                <td>{r.type}</td>
                <td>{(r.source || r.category)?.split("Amount")[0]}</td>
                <td>{r.amount}</td>
                <td>{new Date(r.date).toLocaleDateString("en-GB")}</td>
                <td>
                  <button
                    onClick={() => {
                      console.log("Editing Record:", r); // ✅ here
                      setEditingRecord(r);
                    }}
                  >
                    Edit
                  </button>

                  <button onClick={() => deleteRecord(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
          </table>

          {/* ADD EDIT FORM HERE (AFTER TABLE) */}
          {editingRecord && (
            <div style={{
              marginTop: "20px",
              border: "1px solid gray",
              padding: "15px"
            }}>
              <h3>Edit Record</h3>

              <input
                type="text"
                value={editingRecord.source || editingRecord.category}
                onChange={(e) =>
                  setEditingRecord({
                    ...editingRecord,
                    source: editingRecord.type === "Income" ? e.target.value : undefined,
                    category: editingRecord.type === "Expense" ? e.target.value : undefined
                  })
                }
              />

              <input
                type="number"
                value={editingRecord.amount}
                onChange={(e) =>
                  setEditingRecord({ ...editingRecord, amount: e.target.value })
                }
              />

              <input
                type="date"
                value={
                  editingRecord?.date
                    ? new Date(editingRecord.date).toISOString().split("T")[0]
                    : ""
                }
                onChange={(e) =>
                  setEditingRecord({
                    ...editingRecord,
                    date: e.target.value
                  })
                }
              />

              <br /><br />

              <button onClick={updateRecord}>Update</button>
              <button onClick={() => setEditingRecord(null)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      </div>
    </div>
  );
}

export default Dashboard;