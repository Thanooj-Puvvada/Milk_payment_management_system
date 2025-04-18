import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './RemoveSupplier.css';

const RemoveSupplier = () => {
  const [uniqueId, setUniqueId] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [session, setSession] = useState("Select Session");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const navigate = useNavigate();

  const fetchName = async (uniqueId) => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/customers/${uniqueId}/`);
      if (response.ok) {
        const data = await response.json();
        setName(data.customer);
      } else {
        setName("Customer not found");
      }
    } catch (error) {
      console.error("Error fetching name:", error);
      setName("Error fetching customer data");
    }
  };

  const handleUniqueIdChange = (e) => {
    const newUniqueId = e.target.value;
    setUniqueId(newUniqueId);
    if (newUniqueId.trim() !== "") {
      fetchName(newUniqueId);
    } else {
      setName("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const supplierData = {
      unique_id: uniqueId,
      date,
      session,
    };

    try {
      const response = await fetch("http://127.0.0.1:8000/api/remove-supplier-details/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(supplierData),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setMessage(`${data.message}`);
        clearFormFields();
      } else {
        setSuccess(false);
        setMessage(data.error || "Failed to remove supplier.");
        clearFormFields();
      }
    } catch (error) {
      console.error("Error deleting supplier:", error);
      setSuccess(false);
      setMessage("Error occurred while deleting supplier.");
    }
  };

  const clearFormFields = () => {
    setUniqueId('');
    setName('');
    setDate('');
    setSession('Select Session');
  };

  return (
    <div>
      {/* Navbar Section */}
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <button className="logout" onClick={() => navigate('/suppliers')}>Back</button>
      </div>

      {/* Content Section */}
      <div className="content">
        <h1>Remove Milk Collection Details</h1>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="unique_id"
            placeholder="ID"
            value={uniqueId}
            onChange={handleUniqueIdChange}
            required
          />
          {/* Display the customer name */}
          {uniqueId && (
            <p>
              <strong>Name:</strong> {name ? name : <span style={{ color: "gray" }}>Fetching...</span>}
            </p>
          )}

          <input
            type="date"
            name="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />

          <select name="session" value={session} onChange={(e) => setSession(e.target.value)} required>
            <option value="">Select Session</option>
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>

          <button type="submit">Remove</button>
        </form>

        {/* Display success or error messages */}
        {message && (
          <p style={{ color: success ? "green" : "red" }}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

export default RemoveSupplier;
