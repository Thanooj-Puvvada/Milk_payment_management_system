import React from "react";
import { Link } from "react-router-dom";
import "./ViewDetails.css";

const ViewDetails = () => {
  return (
    <div>
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <Link to="/dashboard" className="logout">Back</Link>
      </div>

      <div className="content">
        <h1>View Milk Details</h1>
        <p>Please choose an action:</p>

        <div className="actions">
          <Link to="/view-by-name" className="action-btn">View By Name</Link>
          <Link to="/view-by-date" className="action-btn">View By Date</Link>
        </div>
      </div>
    </div>
  );
};

export default ViewDetails;
