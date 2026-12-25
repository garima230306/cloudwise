
"use client";

import { useState } from "react";

export default function Home() {
  const [users, setUsers] = useState("800");
  const [storageGB, setStorageGB] = useState("100");
  const [dataOutGB, setDataOutGB] = useState("50");
  const [application, setApplication] = useState("College ERP");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function analyzeWorkload() {
    setLoading(true);
    setError("");
    setResult(null);

    const trafficTemplates = {
      "College ERP": [
        50, 40, 30, 20, 20, 30, 50, 80,
        100, 120, 150, 180, 200, 220, 250,
        200, 180, 150, 120, 100, 80, 70, 60, 50
      ],
      "Food Delivery": [
        20, 15, 10, 10, 15, 25, 40, 60,
        80, 90, 120, 180, 220, 150, 100,
        90, 120, 180, 250, 280, 220, 150, 80, 40
      ],
      "E-commerce": [
        30, 20, 15, 15, 20, 30, 50, 70,
        100, 120, 150, 180, 200, 220, 250,
        280, 300, 350, 400, 380, 300, 200, 100, 50
      ],
    };

    try {
      const response = await fetch("/api/estimate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          users: Number(users),
          traffic: trafficTemplates[application],
          storageGB: Number(storageGB),
          dataOutGB: Number(dataOutGB),
          osControl: false,
          campusData: false,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Calculation failed");
      }

      setResult(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="container">
      <nav className="navbar">
        <h2>☁️ CloudWise</h2>
        <span>Smart Cloud Cost Advisor</span>
      </nav>

      <section className="hero">
        <h1>Make Smarter Cloud Decisions</h1>
        <p>
          Analyze your workload, compare cloud service models
          and find the most cost-effective solution.
        </p>
        <a href="#workload" className="start-btn">
          Get Started →
        </a>
      </section>

      <section id="workload" className="workload">
        <h2>Enter Your Workload Details</h2>
        <p>Provide your application requirements.</p>

        <div className="form-box">
          <label>Number of Users</label>
          <input
            type="number"
            min="1"
            value={users}
            onChange={(e) => setUsers(e.target.value)}
          />

          <label>Storage Required (GB)</label>
          <input
            type="number"
            min="0"
            value={storageGB}
            onChange={(e) => setStorageGB(e.target.value)}
          />

          <label>Monthly Data Transfer (GB)</label>
          <input
            type="number"
            min="0"
            value={dataOutGB}
            onChange={(e) => setDataOutGB(e.target.value)}
          />

          <label>Application Type</label>
          <select
            value={application}
            onChange={(e) => setApplication(e.target.value)}
          >
            <option>College ERP</option>
            <option>Food Delivery</option>
            <option>E-commerce</option>
          </select>

          <button
            type="button"
            onClick={analyzeWorkload}
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Analyze Workload"}
          </button>

          {error && <p className="error">{error}</p>}

          {result && (
            <div className="result-box">
              <h2>Analysis Result</h2>

              <p>
                Service Model: {result.recommendation.serviceModel}
              </p>

              <p>
                Deployment Model: {result.recommendation.deploymentModel}
              </p>

              <h3>Monthly Cost Comparison</h3>

              {Object.entries(result.monthlyCosts).map(([name, cost]) => (
                <p key={name}>
                  {name}: ₹{cost.total.toLocaleString("en-IN")}
                </p>
              ))}

              <h3>Elasticity Results</h3>
              <p>
                Money Saved: ₹
                {result.elasticity.moneySaved.toLocaleString("en-IN")}
              </p>
              <p>
                SLA Breach Hours: {result.elasticity.slaBreachHours}
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
