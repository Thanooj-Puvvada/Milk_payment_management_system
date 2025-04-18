import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AddDistributor.css";

const AddDistributor = () => {
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [session, setSession] = useState("Select Session");
  const [quantity, setQuantity] = useState("");
  const [fatPercentage, setFatPercentage] = useState("");
  const navigate = useNavigate();

  const fetchName = async (uniqueId) => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/customers/${uniqueId}/`);
      if (response.ok) {
        const data = await response.json();
        setName(data.customer);
      } else {
        setName("Not Found");
      }
    } catch (error) {
      console.error("Error fetching name:", error);
      setName("Error");
    }
  };

  const handleIdChange = (e) => {
    const newId = e.target.value;
    setId(newId);
    if (newId.trim() !== "") {
      fetchName(newId);
    } else {
      setName("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const distributorData = {
      unique_id: id,
      date,
      session,
      quantity: parseFloat(quantity),
      fat_percentage: parseFloat(fatPercentage),
    };

    try {
      const response = await fetch("http://127.0.0.1:8000/api/add-distributor/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(distributorData),
      });

      if (response.ok) {
        alert("Distributor entry added successfully!");
        navigate("/distributors");
      } else {
        const errorData = await response.json();
        console.error(errorData);
        alert("Failed to add distributor entry.");
      }
    } catch (error) {
      console.error("Error submitting distributor:", error);
    }
  };

  return (
    <div>
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <button onClick={() => navigate(-1)} className="back-button">Back</button>
      </div>

      <div className="content">
        <h1>Add Distributor Collection Details</h1>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="id"
            placeholder="ID"
            value={id}
            onChange={handleIdChange}
            required
          />
          {id && (
            <p>
              <strong>Name:</strong>{" "}
              {name ? name : <span style={{ color: "gray" }}>Fetching…</span>}
            </p>
          )}

          <input
            type="date"
            name="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />

          <select
            name="session"
            value={session}
            onChange={(e) => setSession(e.target.value)}
            required
          >
            <option value="">Select Session</option>
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>

          <input
            type="number"
            step="0.1"
            name="quantity"
            placeholder="Quantity (liters)"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />

          <input
            type="number"
            step="0.1"
            name="fatPercentage"
            placeholder="Fat Percentage"
            value={fatPercentage}
            onChange={(e) => setFatPercentage(e.target.value)}
            required
          />

          <button type="submit">Submit</button>
        </form>
      </div>
    </div>
  );
};

export default AddDistributor;
