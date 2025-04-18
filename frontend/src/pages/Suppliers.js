import React from 'react';
import { Link } from 'react-router-dom';
import './Suppliers.css';

const Suppliers = () => {
  return (
    <div>
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <Link to="/dashboard" className="logout">Back</Link>
      </div>

      <div className="content">
        <h1>Edit Supplier Details</h1>
        <p>Please choose an action:</p>

        {/* Actions (Add/Remove Supplier Details) */}
        <div className="actions">
          <Link to="/add_supplier" className="action-btn">Add Supplier Details</Link>
          <Link to="/remove_supplier" className="action-btn">Remove Supplier Details</Link>
        </div>
      </div>
    </div>
  );
};

export default Suppliers;
