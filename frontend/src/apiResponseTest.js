const testAPI = async () => {

  const url =
    "http://localhost:5000/calculate-tax/YOUR_USER_ID";

  try {

    // Start Time
    const start = Date.now();

    // API Call
    const response = await fetch(url);

    // Convert Response
    const data = await response.json();

    // End Time
    const end = Date.now();

    // Response Time
    const responseTime = end - start;

    console.log("========== API TEST ==========");
    console.log("URL:", url);
    console.log("Response Time:", responseTime, "ms");
    console.log("Response Data:");
    console.log(data);

  } catch (err) {

    console.log("Error:", err.message);

  }
};

testAPI();