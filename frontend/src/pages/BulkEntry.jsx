import React, { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api";
import AppLayout from "../components/AppLayout";
import { CheckIcon, SearchIcon } from "../components/Icons";

const BulkEntry = () => {
  const [role, setRole] = useState("supplier");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [session, setSession] = useState("AM");
  const [rows, setRows] = useState([]);
  const [rates, setRates] = useState({
    supplier: 8.0,
    distributor: 9.5,
    currency: "₹",
  });
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    apiFetch("/api/settings/rates/")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setRates({
          supplier: data.supplier_rate_per_fat ?? 8.0,
          distributor: data.distributor_rate_per_fat ?? 9.5,
          currency: data.currency_symbol || "₹",
        });
      })
      .catch(() => {});
  }, []);

  const loadSheet = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const params = new URLSearchParams({ role, date, session });
      const res = await apiFetch(`/api/bulk-collection-entry/?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setRows(data.rows || []);
      } else {
        setFeedback({ type: "error", text: data.error || "Failed to load sheet." });
      }
    } catch {
      setFeedback({ type: "error", text: "Could not reach backend server." });
    } finally {
      setLoading(false);
    }
  }, [role, date, session]);

  useEffect(() => {
    loadSheet();
  }, [loadSheet]);

  const activeRate = role === "supplier" ? rates.supplier : rates.distributor;

  const updateRow = (unique_id, field, value) => {
    setFeedback(null);
    setRows((prev) =>
      prev.map((row) =>
        row.unique_id === unique_id ? { ...row, [field]: value } : row
      )
    );
  };

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.unique_id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q)
    );
  }, [rows, query]);

  const totals = useMemo(() => {
    let liters = 0;
    let amount = 0;
    let filled = 0;
    for (const r of rows) {
      const q = parseFloat(r.quantity);
      const f = parseFloat(r.fat_percentage);
      if (q > 0 && f > 0) {
        liters += q;
        amount += activeRate * q * f;
        filled += 1;
      }
    }
    return {
      liters: liters.toFixed(1),
      amount: amount.toFixed(2),
      filled,
    };
  }, [rows, activeRate]);

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/bulk-collection-entry/", {
        method: "POST",
        body: JSON.stringify({
          role,
          date,
          session,
          entries: rows.map((r) => ({
            unique_id: r.unique_id,
            quantity: r.quantity,
            fat_percentage: r.fat_percentage,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFeedback({ type: "success", text: data.message });
        loadSheet();
      } else {
        setFeedback({
          type: "error",
          text: data.error || "Failed to save bulk entries.",
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Could not reach backend server." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout
      title="Bulk Daily Session Entry"
      subtitle="Enter or update an entire AM/PM session across all customers in one grid"
      backTo="/dashboard"
    >
      <div className="surface-card">
        <form onSubmit={handleSaveAll}>
          <div className="form-row" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", marginBottom: 16 }}>
            <div className="field">
              <label htmlFor="bulk-role">Entry Type</label>
              <select
                id="bulk-role"
                className="input-control"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="supplier">Supplier (Purchase)</option>
                <option value="distributor">Distributor (Sales)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="bulk-date">Date</label>
              <input
                id="bulk-date"
                className="input-control"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="bulk-session">Session</label>
              <select
                id="bulk-session"
                className="input-control"
                value={session}
                onChange={(e) => setSession(e.target.value)}
              >
                <option value="AM">AM (Morning)</option>
                <option value="PM">PM (Evening)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="bulk-search">Filter Customer</label>
              <div className="search-box" style={{ maxWidth: "100%" }}>
                <SearchIcon size={16} />
                <input
                  id="bulk-search"
                  className="input-control"
                  type="text"
                  placeholder="ID or name..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {feedback && (
            <div
              className={`alert ${
                feedback.type === "success" ? "alert-success" : "alert-error"
              }`}
              style={{ marginBottom: 16 }}
            >
              {feedback.text}
            </div>
          )}

          {loading ? (
            <div className="empty-state">Loading session sheet...</div>
          ) : rows.length === 0 ? (
            <div className="empty-state">
              No customers registered yet. Add customers first to use bulk entry.
            </div>
          ) : (
            <>
              <div className="table-wrap" style={{ marginBottom: 18 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th style={{ width: 150 }}>Quantity (L)</th>
                      <th style={{ width: 150 }}>Fat %</th>
                      <th style={{ textAlign: "right" }}>
                        Est. Amount ({rates.currency}{activeRate}/fat)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row) => {
                      const q = parseFloat(row.quantity);
                      const f = parseFloat(row.fat_percentage);
                      const est = q > 0 && f > 0 ? activeRate * q * f : 0;

                      return (
                        <tr key={row.unique_id}>
                          <td>
                            <span className="id-badge" style={{ marginRight: 8 }}>
                              {row.unique_id}
                            </span>
                            <span style={{ fontWeight: 600 }}>{row.name}</span>
                            {row.has_existing && (
                              <span
                                className="lookup-pill"
                                style={{ marginLeft: 8, padding: "2px 8px", fontSize: "0.72rem" }}
                              >
                                Saved
                              </span>
                            )}
                          </td>
                          <td>
                            <input
                              className="input-control"
                              type="number"
                              step="0.1"
                              min="0"
                              placeholder="0.0"
                              value={row.quantity}
                              onChange={(e) =>
                                updateRow(row.unique_id, "quantity", e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              className="input-control"
                              type="number"
                              step="0.1"
                              min="0"
                              placeholder="0.0"
                              value={row.fat_percentage}
                              onChange={(e) =>
                                updateRow(row.unique_id, "fat_percentage", e.target.value)
                              }
                            />
                          </td>
                          <td style={{ textAlign: "right", fontWeight: 600 }}>
                            {est > 0 ? `${rates.currency}${est.toFixed(2)}` : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                  <span className="lookup-pill">
                    Filled Rows: {totals.filled} / {rows.length}
                  </span>
                  <span className="lookup-pill">
                    Total Milk: {totals.liters} L
                  </span>
                  <span className="lookup-pill">
                    Total Value: {rates.currency}
                    {totals.amount}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary"
                >
                  <CheckIcon size={16} />
                  <span>{saving ? "Saving Sheet..." : "Save All Entries"}</span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </AppLayout>
  );
};

export default BulkEntry;
