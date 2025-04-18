import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./ByName.css";

const ViewByName = () => {
  const [formData, setFormData] = useState({
    name: "",
    startDate: "",
    endDate: "",
  });
  const [results, setResults] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("http://localhost:8000/api/view-details-by-id/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          unique_id: formData.name,
          start_date: formData.startDate,
          end_date: formData.endDate,
        }),
      });

      const data = await response.json();
      setResults(data.html);
    } catch (error) {
      console.error("Error fetching details:", error);
      alert("Failed to fetch data.");
    }
  };

  return (
    <div>
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <Link to="/view-details" className="back">Back</Link>
      </div>

      <div className="content">
        <h1>View Details by ID</h1>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="ID"
            value={formData.name}
            onChange={handleChange}
            required
          />
          <input
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
            required
          />
          <input
            type="date"
            name="endDate"
            value={formData.endDate}
            onChange={handleChange}
            required
          />
          <button type="submit">Search</button>
        </form>

        {/* Results Table */}
        {results && (
          <div style={{ marginTop: "20px" }} dangerouslySetInnerHTML={{ __html: results }} />
        )}
      </div>
    </div>
  );
};

export default ViewByName;
