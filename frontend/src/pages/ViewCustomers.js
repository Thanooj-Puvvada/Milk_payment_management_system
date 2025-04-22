import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './ViewCustomers.css';

const ViewCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    axios
      .get('http://localhost:8000/api/view-customers/')
      .then((response) => {
        setCustomers(response.data.customers);
      })
      .catch((error) => {
        console.error('Error fetching customers:', error);
      });
  }, []);

  const handleDelete = (unique_id) => {
    axios
      .post('http://localhost:8000/api/remove-customer/', { unique_id })
      .then(() => {
        setCustomers((prev) =>
          prev.filter((c) => c.unique_id !== unique_id)
        );
      })
      .catch((error) => {
        console.error('Error deleting customer:', error);
      });
  };

  return (
    <div>
      {/* Navbar */}
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <button className="back" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>
      <div className="container">
        <h1>Customer Records</h1>
      </div>

      <div className="page-container">
        <div className="customers-list">
          <h2>All Customers</h2>

          {customers.length === 0 ? (
            <p>No customers found.</p>
          ) : (
            <table className="customers-table">
              <thead>
                <tr>
                  <th>Unique ID</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.unique_id}>
                    <td>{customer.unique_id}</td>
                    <td>{customer.name}</td>
                    <td>{customer.phone}</td>
                    <td>
                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(customer.unique_id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewCustomers;
