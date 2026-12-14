import React from "react";
import { Link } from "react-router-dom";
import "./Distributors.css";

const Distributors = () => {
  return (
    <div>
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <Link to="/dashboard" className="logout">Back</Link>
      </div>

      <div className="content">
        <h1>Edit Distributor Details</h1>
        <p>Please choose an action:</p>

        <div className="actions">
          <Link to="/add-distributor" className="action-btn">Add Distributor Details</Link>
          <Link to="/remove-distributor" className="action-btn">Remove Distributor Details</Link>
        </div>
      </div>
    </div>
  );
};

export default Distributors;
