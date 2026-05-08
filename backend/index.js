const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const Income = require('./models/Income');
const Expense = require('./models/Expense');
const TaxRecord = require('./models/TaxRecord');
const User = require('./models/User');
const TaxRule = require("./models/TaxRule");

const { GoogleGenerativeAI } = require("@google/generative-ai");
const genAI = new GoogleGenerativeAI("AIzaSyDhr-a7N35wE1hn4FAKURT7XmMebkPaMTY");

const multer = require("multer");
const Tesseract = require("tesseract.js");
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.js");
const fs = require("fs");
const upload = multer({ dest: "uploads/" });
const bcrypt = require('bcrypt');

app.use(express.json());

mongoose.connect('mongodb://localhost:27017/tax_management')
.then(() => console.log("DB Connected"))
.catch(err => console.log(err));

app.get('/', (req, res) => {
    res.send("Server running");
});

app.listen(5000, () => {
    console.log("Server started on port 5000");
});

// pdf extraction

const extractTextFromPDF = async (filePath) => {
  const data = new Uint8Array(fs.readFileSync(filePath));
  const pdf = await pdfjsLib.getDocument({ data }).promise;

  let text = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    const strings = content.items.map(item => item.str);
    text += strings.join(" ") + "\n";
  }

  return text;
};

//code 1 calculate tax

app.get('/calculate-tax/:user_id', async (req, res) => {
  const user_id = req.params.user_id;

  try {
    console.log("User ID:", user_id);

    // 🔹 Fetch data
    const incomes = await Income.find({ user_id });
    const expenses = await Expense.find({ user_id });

    // =====================================================
    // STEP 1: GET LATEST YEAR (IMPORTANT)
    // =====================================================
    const allRecords = [...incomes, ...expenses];

    let latestDate = new Date();

    if (allRecords.length > 0) {
      latestDate = new Date(
        Math.max(...allRecords.map(r => new Date(r.date)))
      );
    }

    const year = latestDate.getFullYear();

    // =====================================================
    // STEP 2: FILTER DATA BY YEAR
    // =====================================================
    const incomesThisYear = incomes.filter(i =>
      new Date(i.date).getFullYear() === year
    );

    const expensesThisYear = expenses.filter(e =>
      new Date(e.date).getFullYear() === year
    );

    // =====================================================
    // STEP 3: CALCULATE TOTALS (YEARLY)
    // =====================================================
    const totalIncome = incomesThisYear.reduce(
      (sum, i) => sum + Number(i.amount), 0
    );

    const totalExpense = expensesThisYear.reduce(
      (sum, e) => sum + Number(e.amount), 0
    );

    let taxableIncome = totalIncome - totalExpense;

    if (taxableIncome <= 0) {
      return res.json({
        year,
        totalIncome,
        totalExpense,
        taxableIncome: 0,
        taxOld: 0,
        taxNew: 0,
        best: "none",
        slabOld: null,
        slabNew: null
      });
    }

    // =====================================================
    // STEP 4: TAX CALCULATION
    // =====================================================
    const calculateTax = async (regime) => {
      const rules = await TaxRule.find({ regime }).sort({ min: 1 });

      let tax = 0;
      let appliedSlab = null;

      for (let rule of rules) {
        if (taxableIncome >= rule.min && taxableIncome <= rule.max) {
          tax =
            rule.baseTax +
            (taxableIncome - rule.min) * (rule.rate / 100);

          appliedSlab = rule;
          break;
        }
      }

      if (!appliedSlab) return { tax: 0, slab: null };

      // REBATE
      if (regime === "old" && taxableIncome <= 500000) tax = 0;
      if (regime === "new" && taxableIncome <= 700000) tax = 0;

      // CESS (4%)
      if (tax > 0) {
        tax = tax + tax * 0.04;
      }

      return {
        tax: Math.round(tax),
        slab: appliedSlab
      };
    };

    // =====================================================
    // STEP 5: COMPARE REGIMES
    // =====================================================
    const oldResult = await calculateTax("old");
    const newResult = await calculateTax("new");

    let best = "equal";

    if (oldResult.tax < newResult.tax) best = "old";
    else if (newResult.tax < oldResult.tax) best = "new";

    const finalTax =
      best === "old" ? oldResult.tax : newResult.tax;

    // =====================================================
    // STEP 6: SAVE ONE RECORD PER YEAR
    // =====================================================
    await TaxRecord.findOneAndUpdate(
      { user_id, year },   // FIXED
      {
        user_id,
        year,
        totalIncome,
        totalExpense,
        taxableIncome,
        tax: finalTax
      },
      { upsert: true, new: true }
    );

    // =====================================================
    // FINAL RESPONSE
    // =====================================================
    res.json({
      year,
      totalIncome,
      totalExpense,
      taxableIncome,
      taxOld: oldResult.tax,
      taxNew: newResult.tax,
      best,
      slabOld: oldResult.slab,
      slabNew: newResult.slab
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

//code 2 ai-recommendations

app.get('/recommend/:user_id', async (req, res) => {
  const user_id = req.params.user_id;

  try {
    const expenses = await Expense.find({ user_id });
    const taxRecord = await TaxRecord.findOne({ user_id }).sort({ year: -1 });

    let suggestions = [];

    // =====================================================
    //  1. 80C INVESTMENT CHECK
    // =====================================================
    let total80C = 0;

    expenses.forEach(e => {
      if (e.category === "80C") {
        total80C += e.amount;
      }
    });

    if (total80C < 150000) {
      suggestions.push(
        `You can invest ₹${150000 - total80C} more under 80C to save tax`
      );
    }

    // =====================================================
    //  2. 80D MEDICAL INSURANCE
    // =====================================================
    const has80D = expenses.some(e => e.category === "80D");

    if (!has80D) {
      suggestions.push(
        "Consider medical insurance (80D) for additional tax benefits"
      );
    }

    // =====================================================
    // 3. LOW DEDUCTIONS
    // =====================================================
    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

    if (totalExpense < 50000) {
      suggestions.push(
        "Your deductions are low. Consider more tax-saving investments"
      );
    }

    // =====================================================
    //  4. TAX-BASED RECOMMENDATION
    // =====================================================
    if (taxRecord) {
      const { taxableIncome, tax } = taxRecord;

      if (taxableIncome > 700000) {
        suggestions.push(
          "You fall in a higher tax bracket. Consider optimizing deductions or choosing the best regime."
        );
      }

      if (tax > 200000) {
        suggestions.push(
          "Your tax liability is high. Consider better financial planning to reduce tax."
        );
      }
    }

    // =====================================================
    // 5. ANOMALY BASED RECOMMENDATION
    // =====================================================
    if (expenses.length >= 3) {
      const amounts = expenses.map(e => e.amount);

      const mean =
        amounts.reduce((a, b) => a + b, 0) / amounts.length;

      const variance =
        amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;

      const std = Math.sqrt(variance);

      expenses.forEach(e => {
        const z = std === 0 ? 0 : (e.amount - mean) / std;

        if (z > 2) {
          suggestions.push(
            `High spending detected in ${e.category}. Consider reducing it`
          );
        }
      });
    }

    // =====================================================
    //  6. DEFAULT MESSAGE (IMPORTANT FIX)
    // =====================================================
    if (suggestions.length === 0) {
      suggestions.push(
        "Your financial profile looks good. No major recommendations at this time."
      );
    }

    // =====================================================
    // FINAL RESPONSE
    // =====================================================
    res.json({
      total80C,
      totalExpense,
      suggestions
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// code 3-predict tax

app.get('/predict-tax/:user_id', async (req, res) => {
  const user_id = req.params.user_id;

  try {
    const records = await TaxRecord.find({ user_id }).sort({ year: 1 });

    //  STEP 1: Remove invalid data (tax <= 0)
    const filtered = records;

    if (filtered.length < 2) {
      return res.json({
        message: "Not enough valid data for prediction",
        model: "Linear Regression",
        slope: 0,
        intercept: 0,
        predictedTax: 0,
        lastTax: filtered[filtered.length - 1]?.tax || 0,
        warning: "Add more historical tax data"
      });
    }

    //  STEP 2: Prepare data
    const X = filtered.map((_, i) => i);
    const Y = filtered.map(r => r.tax);

    const n = X.length;

    const sumX = X.reduce((a, b) => a + b, 0);
    const sumY = Y.reduce((a, b) => a + b, 0);
    const sumXY = X.reduce((sum, x, i) => sum + x * Y[i], 0);
    const sumX2 = X.reduce((sum, x) => sum + x * x, 0);

    //  STEP 3: Check denominator
    const denominator = (n * sumX2 - sumX * sumX);

    if (denominator === 0) {
      return res.json({
        message: "Invalid data for regression",
        model: "Linear Regression",
        slope: 0,
        intercept: 0,
        predictedTax: 0,
        lastTax: Y[n - 1] || 0,
        warning: "Data not suitable for prediction"
      });
    }

    //  STEP 4: Calculate regression
    const slope =
      (n * sumXY - sumX * sumY) / denominator;

    const intercept =
      (sumY - slope * sumX) / n;

    //  STEP 5: Predict next value
    const nextX = n;
    let predictedTax = slope * nextX + intercept;

    //  STEP 6: Prevent negative tax
    predictedTax = Math.max(0, predictedTax);

    //  STEP 7: Add warning if trend is decreasing
    let warning = null;
    if (slope < 0) {
      warning = "Tax trend is decreasing. Prediction may be unreliable.";
    }

    //  FINAL RESPONSE
    res.json({
      model: "Linear Regression",
      slope: Number(slope.toFixed(2)),
      intercept: Number(intercept.toFixed(2)),
      predictedTax: Math.round(predictedTax),
      lastTax: Y[n - 1],
      dataPoints: n,
      warning
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// code 4 - anomaly detection
app.get('/anomaly/:user_id', async (req, res) => {
  const user_id = req.params.user_id;

  try {
    const expenses = await Expense.find({ user_id });

    if (expenses.length < 3) {
      return res.json({
        message: "Not enough data for anomaly detection"
      });
    }

    //  STEP 1: Group by category
    const categories = {};

    expenses.forEach(e => {
      if (!categories[e.category]) {
        categories[e.category] = [];
      }
      categories[e.category].push(e);
    });

    let anomalies = [];

    //  STEP 2: Process each category separately
    for (let category in categories) {
      const data = categories[category];

      if (data.length < 3) continue; // need enough data

      const amounts = data.map(d => d.amount);

      //  STEP 3: Mean
      const mean =
        amounts.reduce((a, b) => a + b, 0) / amounts.length;

      //  STEP 4: Standard deviation
      const variance =
        amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;

      const std = Math.sqrt(variance);

      // avoid division by zero
      if (std === 0) continue;

      //  STEP 5: Z-score detection
      data.forEach(d => {
        const z = (d.amount - mean) / std;

        //  LOWER threshold for better detection
        if (z > 1) {
          anomalies.push({
            category: d.category,
            amount: d.amount,
            zScore: z.toFixed(2),
            message: "Unusual high expense 🚨"
          });
        }
      });
    }

    res.json({
      totalRecords: expenses.length,
      anomalies
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//code 4 - Login Code

app.post('/login', async (req, res) => {

    const { email, password } = req.body;

    try {

        const user = await mongoose.connection
            .collection('users')
            .findOne({ email });

        if (!user) {
            return res.status(400).json({
                message: "User not found"
            });
        }

        // COMPARE HASHED PASSWORD
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid password"
            });
        }

        res.json({
            message: "Login successful",
            user_id: user._id,
            role: user.role
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }
});

//code 5- Sign up

app.post('/register', async (req, res) => {

    const { name, email, password } = req.body;

    try {

        // EMAIL VALIDATION
        const emailRegex =
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Invalid email format"
            });
        }

        const existingUser = await mongoose
            .connection
            .collection('users')
            .findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        // HASH PASSWORD
        const hashedPassword =
            await bcrypt.hash(password, 10);

        await mongoose.connection
            .collection('users')
            .insertOne({
                name,
                email,
                password: hashedPassword
            });

        res.json({
            message: "User registered successfully"
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }
});

//code 6- Profile code
app.post('/update-profile', async (req, res) => {
  const { user_id, age, occupation, tax_regime } = req.body;

  try {
    const user = await mongoose.connection.collection('users').findOne({
      _id: new mongoose.Types.ObjectId(user_id)
    });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    await mongoose.connection.collection('users').updateOne(
      { _id: user._id },
      {
        $set: {
          age: Number(age),
          occupation,
          tax_regime
        }
      }
    );

    res.json({ message: "Profile updated successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// code 7 - Fetch user

app.get('/user/:id', async (req, res) => {
  try {
    const user = await mongoose.connection.collection('users').findOne({
      _id: new mongoose.Types.ObjectId(req.params.id)
    });

    res.json(user);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// code 8 - add income

app.post('/income', async (req, res) => {
  try {
    console.log("Incoming Income:", req.body); // 🔥 DEBUG

    const { user_id, source, amount, date } = req.body;

    const newIncome = new Income({
      user_id,
      source,
      amount,
      date
    });

    await newIncome.save();

    console.log("Saved Income:", newIncome); // 🔥 DEBUG

    res.json({ message: "Income saved successfully" });

  } catch (err) {
    console.log("Error saving income:", err);
    res.status(500).json({ error: err.message });
  }
});

//code 9 expense

app.post('/expense', async (req, res) => {
  try {
    console.log("Incoming Expense:", req.body);

    const { user_id, category, amount, date } = req.body;

    const newExpense = new Expense({
      user_id,
      category,
      amount,
      date
    });

    await newExpense.save();

    console.log("Saved Expense:", newExpense);

    res.json({ message: "Expense saved successfully" });

  } catch (err) {
    console.log("Error saving expense:", err);
    res.status(500).json({ error: err.message });
  }
});

// code 10 - income summary

app.get('/income/:user_id', async (req, res) => {
  const data = await Income.find({ user_id: req.params.user_id });
  res.json(data);
});

// code 11 - expense summary
app.get('/expense/:user_id', async (req, res) => {
  const data = await Expense.find({ user_id: req.params.user_id });
  res.json(data);
});

// code 12 - income-expense summary

app.get('/records/:user_id', async (req, res) => {
  const user_id = req.params.user_id;

  try {
    const incomes = await Income.find({ user_id });
    const expenses = await Expense.find({ user_id });

    const incomeData = incomes.map(i => ({
      ...i._doc,
      type: "Income"
    }));

    const expenseData = expenses.map(e => ({
      ...e._doc,
      type: "Expense"
    }));

    const allRecords = [...incomeData, ...expenseData];

    res.json(allRecords);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//code 13 - delete api

app.delete('/delete/:id', async (req, res) => {
  const id = req.params.id;

  try {
    await Income.deleteOne({ _id: id });
    await Expense.deleteOne({ _id: id });

    res.json({ message: "Deleted successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//code 14 - edit 

app.put('/update/:id', async (req, res) => {
  const id = req.params.id;
  const data = req.body;

  try {
    // Try updating income
    const income = await Income.findByIdAndUpdate(id, data);

    if (income) {
      return res.json({ message: "Income updated" });
    }

    // Else update expense
    const expense = await Expense.findByIdAndUpdate(id, data);

    if (expense) {
      return res.json({ message: "Expense updated" });
    }

    res.status(404).json({ message: "Record not found" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// code 15- admin user

app.get('/create-admin', async (req, res) => {
  const admin = new User({
    name: "Admin",
    email: "admin@gmail.com",
    password: "admin123",
    role: "admin"
  });

  await admin.save();

  res.json({ message: "Admin created" });
});

//code 16- admin create rule

app.post("/admin/tax-rule", async (req, res) => {
  const rule = new TaxRule(req.body);
  await rule.save();
  res.json({ message: "Rule added" });
});

//code 17 - get rules

app.get("/admin/tax-rule", async (req, res) => {
  const rules = await TaxRule.find().sort({ min: 1 });
  res.json(rules);
});

//code 18 update rules

app.put("/admin/tax-rule/:id", async (req, res) => {
  await TaxRule.findByIdAndUpdate(req.params.id, req.body);
  res.json({ message: "Rule updated" });
});

//code 19 - delete rules
app.delete("/admin/tax-rule/:id", async (req, res) => {
  await TaxRule.findByIdAndDelete(req.params.id);
  res.json({ message: "Rule deleted" });
});

//code 20 - update tax rules
app.put("/admin/tax-rule/:id", async (req, res) => {
  await TaxRule.findByIdAndUpdate(req.params.id, req.body);
  res.json({ message: "Rule updated" });
});

//code 21 - upload doc

app.post("/upload-document", upload.single("file"), async (req, res) => {
  try {
    const filePath = req.file.path;
    let text = "";

    console.log("Function:", typeof extractTextFromPDF);

    // 🔹 TEXT EXTRACTION
    if (req.file.mimetype === "application/pdf") {
      text = await extractTextFromPDF(filePath);

      // fallback OCR if PDF has no text layer
      if (!text || text.trim().length < 10) {
        console.log("⚠ Using OCR fallback");
        const result = await Tesseract.recognize(filePath, "eng");
        text = result.data.text;
      }
    } else {
      const result = await Tesseract.recognize(filePath, "eng");
      text = result.data.text;
    }

    console.log("Extracted Text:\n", text);

    // NORMALIZE TEXT (important)
    const cleanText = text.replace(/\n/g, " ").trim();

    //  DEBUG HERE (ADD THIS)
    console.log("Extracted Text:", cleanText);

    // AMOUNT (robust)
    const amountMatch = cleanText.match(/Amount[:\s₹-]*\s*(\d+(\.\d{1,2})?)/i);
    const amount = amountMatch ? Number(amountMatch[1]) : 0;

    let source = null;

    //  Extract everything before "Amount"
    if (cleanText.includes("Amount")) {
      source = cleanText.split("Amount")[0].trim();
    }

    //  CLEAN IT PROPERLY
    if (source) {
      source = source
        .replace(/INCOME REPORT/i, "")
        .replace(/EXPENSE REPORT/i, "")
        .replace(/Source:/i, "")
        .replace(/Date:.*/i, "")
        .trim();
    }

    //  FINAL SAFETY
    if (!source || source.length < 2) {
      source = "Document Upload";
    }

    // cleanup unwanted words
    if (source) {
      source = source
        .replace(/INCOME REPORT/i, "")
        .replace(/EXPENSE REPORT/i, "")
        .replace(/Source:/i, "")
        .trim();
    }

    //  CATEGORY
    let category = null;

    if (/Category/i.test(cleanText)) {
      const match = cleanText.match(/Category[:\s-]*([^A]+?)\s*(Amount|Date|$)/i);
      if (match) category = match[1].trim();
    }

    //  DATE
    let extractedDate = new Date();

    const dateMatch = cleanText.match(
      /Date[:\s-]*(\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})/i
    );

    console.log("Date Match:", dateMatch);

    if (dateMatch) {
      let dateStr = dateMatch[1];

      if (/^\d{2}[-/]\d{2}[-/]\d{4}$/.test(dateStr)) {
        const [d, m, y] = dateStr.split(/[-/]/);
        dateStr = `${y}-${m}-${d}`;
      }

      extractedDate = new Date(dateStr);
    } else {
      // fallback
      const genericDate = cleanText.match(/\d{4}[-/]\d{2}[-/]\d{2}/);
      if (genericDate) {
        extractedDate = new Date(genericDate[0]);
      }
    }

    //  TYPE DETECTION (fixed logic)
    let type = "unknown";
    const upperText = cleanText.toUpperCase();

    if (upperText.includes("INCOME")) {
      type = "income";
    } else if (upperText.includes("EXPENSE")) {
      type = "expense";
    } else if (source) {
      type = "income";
    } else if (category) {
      type = "expense";
    }

    //  VALIDATION
    if (!amount || type === "unknown") {
      return res.json({
        text,
        amount,
        source,
        category,
        type,
        message: "Extraction failed ❌"
      });
    }

    //  SAVE TO DB
    let saved = null;

    if (type === "income") {
      saved = await Income.create({
        user_id: req.body.user_id,
        source: source || "Document Upload",
        amount,
        date: extractedDate
      });
    }

    if (type === "expense") {
      saved = await Expense.create({
        user_id: req.body.user_id,
        category: category || "Document Upload",
        amount,
        date: extractedDate
      });
    }

    //  delete temp file
    fs.unlinkSync(filePath);

    res.json({
      text,
      amount,
      source,
      category,
      type,
      saved,
      date: extractedDate
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// code 22 - chatbot

const axios = require("axios");

app.post("/chatbot", async (req, res) => {
  const { message } = req.body;

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash-lite:generateContent?key=AIzaSyDhr-a7N35wE1hn4FAKURT7XmMebkPaMTY`,
      {
        contents: [
          {
            parts: [{ text: message }]
          }
        ]
      }
    );

    const reply =
      response.data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No response";

    res.json({ reply });

  } catch (err) {
    console.log("Gemini Error:", err.response?.data || err.message);

    //  HANDLE LIMITS
    if (err.response?.status === 429) {
      return res.json({
        reply: "Too many requests. Please wait a minute."
      });
    }

    res.json({ reply: "AI error. Try again." });
  }
});

// code 23 to get all ai models available

app.get("/list-models", async (req, res) => {
  try {
    const response = await axios.get(
      `https://generativelanguage.googleapis.com/v1/models?key=AIzaSyDhr-a7N35wE1hn4FAKURT7XmMebkPaMTY`
    );

    console.log("Available Models:", response.data);

    res.json(response.data);

  } catch (err) {
    console.log("Error fetching models:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch models" });
  }
});