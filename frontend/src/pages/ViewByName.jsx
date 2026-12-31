import React, { useState } from "react";
import { apiFetch } from "../api";
import AppLayout from "../components/AppLayout";
import CustomerPicker from "../components/CustomerPicker";
import { DownloadIcon, SearchIcon } from "../components/Icons";

const ViewByName = () => {
  const [formData, setFormData] = useState({
    name: "",
    startDate: "",
    endDate: "",
  });
  const [results, setResults] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setError("");
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.endDate < formData.startDate) {
      setError("End date must be on or after start date.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await apiFetch("/api/view-details-by-id/", {
        method: "POST",
        body: JSON.stringify({
          unique_id: formData.name.trim(),
          start_date: formData.startDate,
          end_date: formData.endDate,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setResults("");
        setError(data.error || "Failed to fetch records for this ID.");
      } else {
        setResults(data.html || "");
      }
    } catch {
      setError("Could not reach the server. Please verify the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (formData.name.trim()) params.set("unique_id", formData.name.trim());
      if (formData.startDate && formData.endDate) {
        params.set("start_date", formData.startDate);
        params.set("end_date", formData.endDate);
      }
      const res = await apiFetch(`/api/export-records-csv/?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to export CSV");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `milk_records_${formData.name.trim() || "all"}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Failed to export CSV records.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppLayout
      title="View Details by ID"
      subtitle="Inspect milk collection logs for a specific customer across a date range"
      backTo="/view-details"
    >
      <div className="form-card">
        <div className="form-card-header">
          <h2>Search by Customer ID</h2>
          <p>Select a customer and inclusive start/end dates.</p>
        </div>

        <form className="modern-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <CustomerPicker
            id="view-by-name-id"
            label="Customer"
            value={formData.name}
            onChange={(val) => {
              setError("");
              setFormData((prev) => ({ ...prev, name: val }));
            }}
          />

          <div className="form-row">
            <div className="field">
              <label htmlFor="view-start">Start Date</label>
              <input
                id="view-start"
                className="input-control"
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="view-end">End Date</label>
              <input
                id="view-end"
                className="input-control"
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <button type="submit" disabled={loading} className="btn btn-primary">
              <SearchIcon size={16} />
              <span>{loading ? "Searching..." : "Search Records"}</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportCsv}
              className="btn btn-secondary"
            >
              <DownloadIcon size={16} />
              <span>{exporting ? "Exporting..." : "Export CSV"}</span>
            </button>
          </div>
        </form>
      </div>

      {results && (
        <div
          className="report-html-wrapper"
          dangerouslySetInnerHTML={{ __html: results }}
        />
      )}
    </AppLayout>
  );
};

export default ViewByName;
