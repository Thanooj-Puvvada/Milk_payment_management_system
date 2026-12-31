import React, { useState } from "react";
import { apiFetch } from "../api";
import AppLayout from "../components/AppLayout";
import { SearchIcon } from "../components/Icons";

const ViewByDate = () => {
  const [formData, setFormData] = useState({
    date: new Date().toISOString().slice(0, 10),
    session: "",
  });
  const [resultHtml, setResultHtml] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setError("");
    setResultHtml("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch("/api/view-details-by-session/", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setResultHtml("");
        setError(data.error || "Failed to fetch records for this date.");
      } else {
        setResultHtml(data.html || "");
      }
    } catch {
      setError("Could not reach the server. Please verify the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout
      title="View Details by Date"
      subtitle="Review all AM or PM entries logged on a single date"
      backTo="/view-details"
    >
      <div className="form-card">
        <div className="form-card-header">
          <h2>Search by Session Date</h2>
          <p>Pick a date and AM/PM session to view recorded entries.</p>
        </div>

        <form className="modern-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="form-row">
            <div className="field">
              <label htmlFor="session-date">Date</label>
              <input
                id="session-date"
                className="input-control"
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="session-type">Session</label>
              <select
                id="session-type"
                className="input-control"
                name="session"
                value={formData.session}
                onChange={handleChange}
                required
              >
                <option value="">Select Session</option>
                <option value="AM">AM (Morning)</option>
                <option value="PM">PM (Evening)</option>
              </select>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary">
            <SearchIcon size={16} />
            <span>{loading ? "Searching..." : "Search Records"}</span>
          </button>
        </form>
      </div>

      {resultHtml && (
        <div
          className="report-html-wrapper"
          dangerouslySetInnerHTML={{ __html: resultHtml }}
        />
      )}
    </AppLayout>
  );
};

export default ViewByDate;
