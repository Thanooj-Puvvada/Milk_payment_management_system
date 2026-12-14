import React from 'react';
import { Link } from 'react-router-dom';
import './Customers.css';

const Customers = () => {
  return (
    <div>
      {/* Navbar Section */}
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <Link to="/dashboard" className="logout">Back</Link>
      </div>

      {/* Content Section */}
      <div className="content">
        <h1>Edit Customers Details</h1>
        <p>Please choose an action:</p>

        {/* Actions (Add/Remove Supplier Details) */}
        <div className="actions">
          <Link to="/add-customers" className="action-btn">Add Customers Details</Link>
          <Link to="/view-customers" className="action-btn">View Customers Details</Link>
        </div>
      </div>
    </div>
  );
};

export default Customers;
