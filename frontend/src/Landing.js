import React from "react";
import { useNavigate } from "react-router-dom";
import "./Landing.css";

/* ── SVG Icons ───────────────────────── */

const LogoIcon = () => (
  <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
    <path
      d="M11 2L19 6.5V15.5L11 20L3 15.5V6.5L11 2Z"
      stroke="#fff"
      strokeWidth="1.6"
      fill="none"
    />
    <path
      d="M11 8V14M8 11H14"
      stroke="#fff"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const StarIcon = () => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
    <path
      d="M8.5 1.5L11 7H16L12 10.5L13.5 15.5L8.5 12.5L3.5 15.5L5 10.5L1 7H6L8.5 1.5Z"
      fill="#388bfd"
    />
  </svg>
);

const DocIcon = () => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
    <rect
      x="2.5"
      y="2.5"
      width="12"
      height="12"
      rx="2"
      stroke="#14d2a0"
      strokeWidth="1.5"
    />
    <path
      d="M5.5 8.5H11.5M5.5 6H11.5M5.5 11H9"
      stroke="#14d2a0"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

const TrendIcon = () => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
    <path
      d="M2 12L6.5 7.5L10 10.5L15 5"
      stroke="#ef9f27"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="15" cy="5" r="1.5" fill="#ef9f27" />
  </svg>
);

const ShieldIcon = () => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
    <path
      d="M8.5 2L14 4.5V9C14 12 11.5 14.5 8.5 15.5C5.5 14.5 3 12 3 9V4.5L8.5 2Z"
      stroke="#ef4444"
      strokeWidth="1.5"
      fill="none"
    />
    <path
      d="M6 8.5L8 10.5L11 7"
      stroke="#ef4444"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ChartIcon = () => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none">
    <rect x="2" y="9" width="3" height="6" rx="1" fill="#a78bfa" />
    <rect x="7" y="5" width="3" height="10" rx="1" fill="#a78bfa" />
    <rect x="12" y="2" width="3" height="13" rx="1" fill="#a78bfa" opacity="0.6" />
  </svg>
);

/* ── Features ───────────────────────── */

const FEATURES = [
  {
    icon: <DocIcon />,
    color: "teal",
    title: "OCR Processing",
    desc: "Extracts financial data from bills and documents automatically.",
  },
  {
    icon: <StarIcon />,
    color: "blue",
    title: "AI Based Recommendation System",
    desc: "Provides intelligent tax-saving suggestions.",
  },
  {
    icon: <TrendIcon />,
    color: "amber",
    title: "Future Tax Prediction",
    desc: "Predicts future tax liabilities using AI analysis.",
  },
  {
    icon: <ShieldIcon />,
    color: "red",
    title: "Anomaly Detection",
    desc: "Detects unusual financial activities instantly.",
  },
  {
    icon: <ChartIcon />,
    color: "violet",
    title: "AI Chatbot",
    desc: "Answers tax-related queries in real time.",
  },
];

/* ── Component ───────────────────────── */

function Landing() {
  const navigate = useNavigate();

  return (
    <div className="tm-page">

      <nav className="tm-nav">
        <div className="tm-logo">
          <div className="tm-logo-icon">
            <LogoIcon />
          </div>
          <span className="tm-logo-name">TaxMind</span>
        </div>

        <div className="tm-nav-links">
          <button
            className="tm-nav-cta"
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>
        </div>
      </nav>

      <section className="tm-hero">
        <div className="tm-badge">
          <div className="tm-badge-dot"></div>
          <span>AI POWERED TAX MANAGEMENT</span>
        </div>

        <h1 className="tm-h1">
          AI Intelligent Tax
          <span className="tm-accent"> Management System</span>
        </h1>

        <p className="tm-sub">
          TaxMind helps users manage taxes efficiently using AI-powered
          recommendations, OCR processing, anomaly detection, and future tax
          prediction.
        </p>

        <div className="tm-btns">
          <button
            className="tm-btn-primary"
            onClick={() => navigate("/register")}
          >
            Get Started
          </button>

          <button
            className="tm-btn-secondary"
            onClick={() => navigate("/login")}
          >
            Login
          </button>
        </div>
      </section>

      <section className="tm-features">
        {FEATURES.map((feature) => (
          <div className="tm-feature-card" key={feature.title}>
            <div className={`tm-icon ${feature.color}`}>
              {feature.icon}
            </div>

            <h3>{feature.title}</h3>
            <p>{feature.desc}</p>
          </div>
        ))}
      </section>

      <section className="tm-roles">
        <h2>User Roles</h2>

        <div className="tm-role-container">

          <div className="tm-role-card">
            <span className="tm-role user">USER</span>

            <h3>Tax Calculator</h3>

            <ul>
              <li>Submit income and expense details</li>
              <li>Receive AI recommendations</li>
              <li>View future tax predictions</li>
              <li>Access financial summaries</li>
            </ul>
          </div>

          <div className="tm-role-card">
            <span className="tm-role admin">ADMIN</span>

            <h3>Administrator</h3>

            <ul>
              <li>Update Tax Rules</li>
              <li>Access analytics dashboard</li>
            </ul>
          </div>

        </div>
      </section>

      <footer className="tm-footer">

        <div className="tm-footer-brand">
          <div className="tm-logo-icon">
            <LogoIcon />
          </div>

          <span>TaxMind</span>
        </div>

        <p>© 2026 TaxMind. All rights reserved.</p>

      </footer>
    </div>
  );
}

export default Landing;