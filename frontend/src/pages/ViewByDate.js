import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./ByDate.css";

const ViewByDate = () => {
  const [formData, setFormData] = useState({
    date: "",
    session: "",
  });
  const [resultHtml, setResultHtml] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setResultHtml("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("http://localhost:8000/api/view-details-by-session/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      setResultHtml(data.html);
    } catch (error) {
      console.error("Error fetching data:", error);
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
        <h1>View Details by Date</h1>
        <form onSubmit={handleSubmit}>
          <input
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
          <select
            name="session"
            value={formData.session}
            onChange={handleChange}
            required
          >
            <option value="">Select Session</option>
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
          <button type="submit">Search</button>
        </form>

        {/* Display HTML result if available */}
        {resultHtml && (
          <div
            style={{ marginTop: "20px" }}
            dangerouslySetInnerHTML={{ __html: resultHtml }}
          />
        )}
      </div>
    </div>
  );
};

export default ViewByDate;
