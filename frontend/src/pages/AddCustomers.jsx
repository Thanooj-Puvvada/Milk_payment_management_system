import React, { useState } from "react";
import axios from "axios";
import "../api";
import API_BASE_URL from "../config";
import AppLayout from "../components/AppLayout";

const AddCustomer = () => {
  const [newCustomer, setNewCustomer] = useState({
    id: "",
    name: "",
    phone: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFeedback(null);
    setNewCustomer((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/add-customer/`, {
        unique_id: newCustomer.id.trim(),
        name: newCustomer.name.trim(),
        phone: newCustomer.phone.trim(),
      });
      setFeedback({
        type: "success",
        text: response.data?.message || "Customer added successfully!",
      });
      setNewCustomer({ id: "", name: "", phone: "" });
    } catch (error) {
      const msg =
        error.response?.data?.error ||
        "Failed to add customer. Please check the ID and try again.";
      setFeedback({ type: "error", text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout
      title="Add Customer"
      subtitle="Register a new customer into the dairy directory"
      backTo="/customers"
    >
      <div className="form-card">
        <div className="form-card-header">
          <h2>Customer Registration</h2>
          <p>Assign a unique ID used across supplier, distributor, and billing records.</p>
        </div>

        <form className="modern-form" onSubmit={handleSubmit}>
          {feedback && (
            <div
              className={`alert ${
                feedback.type === "success" ? "alert-success" : "alert-error"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="field">
            <label htmlFor="customer-id">Unique ID</label>
            <input
              id="customer-id"
              className="input-control"
              type="text"
              name="id"
              placeholder="e.g. C001"
              value={newCustomer.id}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="customer-name">Full Name</label>
            <input
              id="customer-name"
              className="input-control"
              type="text"
              name="name"
              placeholder="Enter customer name"
              value={newCustomer.name}
              onChange={handleInputChange}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="customer-phone">Phone Number</label>
            <input
              id="customer-phone"
              className="input-control"
              type="text"
              name="phone"
              placeholder="Enter phone number"
              value={newCustomer.phone}
              onChange={handleInputChange}
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? "Saving..." : "Save Customer"}
          </button>
        </form>
      </div>
    </AppLayout>
  );
};

export default AddCustomer;
