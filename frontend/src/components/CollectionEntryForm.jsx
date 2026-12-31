import React, { useState } from "react";
import { apiFetch } from "../api";
import AppLayout from "./AppLayout";
import CustomerPicker from "./CustomerPicker";

const ROLE_CONFIG = {
  supplier: {
    label: "Supplier",
    backTo: "/suppliers",
    addEndpoint: "/api/add-supplier/",
    removeEndpoint: "/api/remove-supplier-details/",
  },
  distributor: {
    label: "Distributor",
    backTo: "/distributors",
    addEndpoint: "/api/add-distributor/",
    removeEndpoint: "/api/remove-distributor-details/",
  },
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const CollectionEntryForm = ({ role, mode }) => {
  const cfg = ROLE_CONFIG[role];
  const isAdd = mode === "add";

  const [uniqueId, setUniqueId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [session, setSession] = useState("");
  const [quantity, setQuantity] = useState("");
  const [fatPercentage, setFatPercentage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [duplicateInfo, setDuplicateInfo] = useState(null);

  const resetForm = () => {
    setUniqueId("");
    setDate(todayISO());
    setSession("");
    setQuantity("");
    setFatPercentage("");
    setDuplicateInfo(null);
  };

  const submitEntry = async (updateExisting = false) => {
    setSubmitting(true);
    setFeedback(null);
    if (!updateExisting) {
      setDuplicateInfo(null);
    }

    const endpoint = isAdd ? cfg.addEndpoint : cfg.removeEndpoint;
    const payload = isAdd
      ? {
          unique_id: uniqueId.trim(),
          date,
          session,
          quantity: parseFloat(quantity),
          fat_percentage: parseFloat(fatPercentage),
          update_existing: updateExisting,
        }
      : {
          unique_id: uniqueId.trim(),
          date,
          session,
        };

    try {
      const response = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        setFeedback({
          type: "success",
          text:
            data.message ||
            `${cfg.label} entry ${isAdd ? "saved" : "removed"} successfully.`,
        });
        resetForm();
      } else if (response.status === 409 && data.duplicate) {
        setDuplicateInfo(data.existing || {});
        setFeedback({
          type: "error",
          text: data.error,
        });
      } else {
        setFeedback({
          type: "error",
          text:
            data.error ||
            `Failed to ${isAdd ? "save" : "remove"} ${cfg.label.toLowerCase()} entry.`,
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Could not reach the backend server. Please verify it is running.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitEntry(false);
  };

  return (
    <AppLayout
      title={`${isAdd ? "Add" : "Remove"} ${cfg.label} Entry`}
      subtitle={
        isAdd
          ? `Record daily milk ${role === "supplier" ? "collection" : "dispatch"} details`
          : `Delete an existing ${cfg.label.toLowerCase()} session entry`
      }
      backTo={cfg.backTo}
    >
      <div className="form-card">
        <div className="form-card-header">
          <h2>
            {isAdd ? `New ${cfg.label} Entry` : `Remove ${cfg.label} Entry`}
          </h2>
          <p>Choose a customer from the directory or enter their unique ID.</p>
        </div>

        <form className="modern-form" onSubmit={handleSubmit}>
          {feedback && (
            <div
              className={`alert ${
                feedback.type === "success" ? "alert-success" : "alert-error"
              }`}
            >
              <div>{feedback.text}</div>
              {duplicateInfo && isAdd && (
                <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.82rem" }}>
                    Existing: {duplicateInfo.quantity} L @ {duplicateInfo.fat_percentage}% fat
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={submitting}
                    onClick={() => submitEntry(true)}
                  >
                    Update Existing Entry
                  </button>
                </div>
              )}
            </div>
          )}

          <CustomerPicker
            id="collection-customer-id"
            label="Customer"
            value={uniqueId}
            onChange={(val) => {
              setUniqueId(val);
              setFeedback(null);
              setDuplicateInfo(null);
            }}
          />

          <div className="form-row">
            <div className="field">
              <label htmlFor="entry_date">Date</label>
              <input
                id="entry_date"
                className="input-control"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setDuplicateInfo(null);
                }}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="entry_session">Session</label>
              <select
                id="entry_session"
                className="input-control"
                value={session}
                onChange={(e) => {
                  setSession(e.target.value);
                  setDuplicateInfo(null);
                }}
                required
              >
                <option value="">Select Session</option>
                <option value="AM">AM (Morning)</option>
                <option value="PM">PM (Evening)</option>
              </select>
            </div>
          </div>

          {isAdd && (
            <div className="form-row">
              <div className="field">
                <label htmlFor="entry_quantity">Quantity (Liters)</label>
                <input
                  id="entry_quantity"
                  className="input-control"
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="0.0"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="entry_fat">Fat Percentage (%)</label>
                <input
                  id="entry_fat"
                  className="input-control"
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="0.0"
                  value={fatPercentage}
                  onChange={(e) => setFatPercentage(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`btn ${isAdd ? "btn-primary" : "btn-danger"}`}
          >
            {submitting
              ? "Processing..."
              : isAdd
              ? `Save ${cfg.label} Entry`
              : `Remove ${cfg.label} Entry`}
          </button>
        </form>
      </div>
    </AppLayout>
  );
};

export default CollectionEntryForm;
