import React from "react";
import { Link } from "react-router-dom";
import bgImage from "../assets/LoginBG.jpg";
import { ArrowRightIcon, MilkIcon } from "../components/Icons";

const Home = () => {
  return (
    <div
      className="auth-screen"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="auth-card" style={{ textAlign: "center" }}>
        <div className="auth-header">
          <div className="brand-badge">
            <MilkIcon size={24} />
          </div>
          <h1>Milk Payment Management</h1>
          <p>
            Track daily AM/PM milk collections, supplier &amp; distributor
            entries, and export PDF payment statements.
          </p>
        </div>

        <Link to="/login" className="btn btn-primary" style={{ width: "100%" }}>
          <span>Go to Admin Login</span>
          <ArrowRightIcon size={16} />
        </Link>
      </div>
    </div>
  );
};

export default Home;
