import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Payments() {
  const [formData, setFormData] = useState({
    name: "",
    start_date: "",
    end_date: "",
    type: "Select Type",
  });

  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    if (formData.name) {
      fetchCustomerName(formData.name);
    } else {
      setCustomerName("");
    }
  }, [formData.name]);

  const fetchCustomerName = async (unique_id) => {
    try {
      const response = await fetch(
        `http://localhost:8000/api/customers/${unique_id}`
      );
      if (response.ok) {
        const data = await response.json();
        setCustomerName(data.customer);
      } else {
        setCustomerName("");
      }
    } catch (error) {
      console.error("Error fetching customer name:", error);
      setCustomerName("");
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDownloadPDF = async () => {
    setLoading(true);
    setError("");

    try {
      const url =
        formData.type === "supplier"
          ? "http://localhost:8000/api/generate-supplier-payment/"
          : "http://localhost:8000/api/generate-distributor-payment/";

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          unique_id: formData.name,
          start_date: formData.start_date,
          end_date: formData.end_date,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }

      const blob = await response.blob();
      const pdfUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.download = `${formData.type}_payment_${formData.name}.pdf`;
      link.click();

      resetForm();

    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      start_date: "",
      end_date: "",
      type: "Select Type",
    });
    setCustomerName("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleDownloadPDF();
  };

  return (
    <div style={{ maxWidth: "500px", margin: "0 auto", padding: "20px" }}>
      {/* ✅ Navbar */}
      <div className="navbar">
        <h1>Milk Payment Management System</h1>
        <button onClick={() => navigate(-1)} className="back-button">
          Back
        </button>
      </div>
      <div className="content">
        <h1>Generate Payment</h1>
      </div>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Customer Unique ID:</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="ID"
          />
        </div>

        {customerName && (
          <p style={{
            textAlign: 'center',
            fontWeight: 'bold',
            margin: '10px 0',
            fontSize: '1rem'
          }}>
            Name: {customerName}
          </p>
        )}

        <div>
          <label>Payment For:</label>
          <select
            name="type"
            value={formData.type}
            onChange={handleChange}
            required
          >
            <option value=" ">Select Type</option>
            <option value="supplier">Supplier</option>
            <option value="distributor">Distributor</option>
          </select>
        </div>

        <div>
          <label>Start Date:</label>
          <input
            type="date"
            name="start_date"
            value={formData.start_date}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label>End Date:</label>
          <input
            type="date"
            name="end_date"
            value={formData.end_date}
            onChange={handleChange}
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "Generating..." : "Download PDF"}
        </button>
      </form>

      {error && (
        <p style={{ color: "red", marginTop: "10px" }}>Error: {error}</p>
      )}
    </div>
  );
}

export default Payments;
