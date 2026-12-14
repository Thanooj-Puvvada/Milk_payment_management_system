import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AddCustomers.css';

const AddCustomer = () => {
  const navigate = useNavigate();
  const [newCustomer, setNewCustomer] = useState({
    id: '',
    name: '',
    phone: '',
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewCustomer((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const customerData = {
      unique_id: newCustomer.id,
      name: newCustomer.name,
      phone: newCustomer.phone
    };

    axios.post('http://localhost:8000/api/add-customer/', customerData)
      .then(() => {
        alert('Customer added successfully!');
      })
      .catch((error) => {
        console.error('Error adding customer:', error);
        alert('Failed to add customer. Please check console.');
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

      {/* Page Content */}
      <div className="content">
        <h1>Add Customer</h1>
        <div className="add-customer-form">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>ID:</label>
              <input
                type="text"
                name="id"
                value={newCustomer.id}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Name:</label>
              <input
                type="text"
                name="name"
                value={newCustomer.name}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Phone:</label>
              <input
                type="text"
                name="phone"
                value={newCustomer.phone}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="button-group">
              <button type="submit" className="submit-btn">Save Customer</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddCustomer;
