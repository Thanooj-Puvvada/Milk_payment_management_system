import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api";
import AppLayout from "../components/AppLayout";
import CustomerPicker from "../components/CustomerPicker";
import { PlusIcon, TrashIcon } from "../components/Icons";

const Advances = () => {
  const [form, setForm] = useState({
    unique_id: "",
    role: "supplier",
    date: new Date().toISOString().slice(0, 10),
    amount: "",
    note: "",
  });
  const [advances, setAdvances] = useState([]);
  const [currency, setCurrency] = useState("₹");
  const [filterId, setFilterId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadAdvances = useCallback(() => {
    const params = new URLSearchParams();
    if (filterId.trim()) params.set("unique_id", filterId.trim());
    apiFetch(`/api/advances/?${params.toString()}`)
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setAdvances(data.advances || []);
      })
      .catch(() => {});
  }, [filterId]);

  useEffect(() => {
    apiFetch("/api/settings/rates/")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setCurrency(data.currency_symbol || "₹");
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAdvances();
  }, [loadAdvances]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await apiFetch("/api/advances/add/", {
        method: "POST",
        body: JSON.stringify({
          unique_id: form.unique_id.trim(),
          role: form.role,
          date: form.date,
          amount: parseFloat(form.amount),
          note: form.note.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFeedback({ type: "success", text: data.message });
        setForm((prev) => ({ ...prev, amount: "", note: "" }));
        loadAdvances();
      } else {
        setFeedback({
          type: "error",
          text: data.error || "Failed to record advance.",
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Could not reach backend server." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setFeedback(null);
    try {
      const res = await apiFetch(`/api/advances/${id}/delete/`, {
        method: "POST",
      });
      if (res.ok) {
        setFeedback({ type: "success", text: "Advance entry removed." });
        loadAdvances();
      }
    } catch {
      setFeedback({ type: "error", text: "Failed to delete advance entry." });
    }
  };

  const totalAmount = advances.reduce((sum, a) => sum + Number(a.amount || 0), 0);

  return (
    <AppLayout
      title="Advances & Deductions"
      subtitle="Record cash advances or feed deductions automatically subtracted from payment bills"
      backTo="/dashboard"
    >
      <div className="form-card" style={{ maxWidth: 640 }}>
        <div className="form-card-header">
          <h2>Record Advance / Deduction</h2>
          <p>
            Entries within a billing period are automatically deducted on the
            statement and PDF.
          </p>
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

          <CustomerPicker
            id="advance-customer-id"
            label="Customer"
            value={form.unique_id}
            onChange={(val) => {
              setFeedback(null);
              setForm((prev) => ({ ...prev, unique_id: val }));
            }}
          />

          <div className="form-row">
            <div className="field">
              <label htmlFor="adv-role">Account Type</label>
              <select
                id="adv-role"
                className="input-control"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="supplier">Supplier</option>
                <option value="distributor">Distributor</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="adv-date">Date</label>
              <input
                id="adv-date"
                className="input-control"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="adv-amount">Amount ({currency})</label>
              <input
                id="adv-amount"
                className="input-control"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="adv-note">Note / Reason</label>
              <input
                id="adv-note"
                className="input-control"
                type="text"
                placeholder="e.g. Cash advance, Cattle feed"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary">
            <PlusIcon size={16} />
            <span>{submitting ? "Saving..." : "Save Advance / Deduction"}</span>
          </button>
        </form>
      </div>

      <section className="surface-card" style={{ marginTop: 28 }}>
        <div className="table-toolbar">
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
              Advances &amp; Deductions Ledger
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--text-muted)" }}>
              Total listed: {currency}
              {totalAmount.toFixed(2)}
            </p>
          </div>

          <input
            className="input-control"
            style={{ maxWidth: 220 }}
            type="text"
            placeholder="Filter by Customer ID..."
            value={filterId}
            onChange={(e) => setFilterId(e.target.value)}
          />
        </div>

        {advances.length === 0 ? (
          <div className="empty-state">No advances or deductions recorded yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Account</th>
                  <th>Note</th>
                  <th>Amount</th>
                  <th style={{ textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {advances.map((item) => (
                  <tr key={item.id}>
                    <td>{item.date}</td>
                    <td style={{ fontWeight: 600 }}>
                      {item.customer_name}{" "}
                      <span className="id-badge">{item.unique_id}</span>
                    </td>
                    <td style={{ textTransform: "capitalize" }}>{item.role}</td>
                    <td>{item.note || "—"}</td>
                    <td style={{ fontWeight: 700, color: "var(--danger-600)" }}>
                      -{currency}
                      {Number(item.amount).toFixed(2)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(item.id)}
                      >
                        <TrashIcon size={14} />
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppLayout>
  );
};

export default Advances;
