import React, { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api";
import AppLayout from "../components/AppLayout";
import CustomerPicker from "../components/CustomerPicker";
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  MessageIcon,
  SearchIcon,
} from "../components/Icons";

function Payments() {
  const [formData, setFormData] = useState({
    name: "",
    start_date: "",
    end_date: "",
    type: "",
    rate_per_fat: "",
  });
  const [defaultRates, setDefaultRates] = useState({
    supplier: 8.0,
    distributor: 9.5,
    currency: "₹",
  });

  const [preview, setPreview] = useState(null);
  const [messageDraft, setMessageDraft] = useState("");
  const [history, setHistory] = useState([]);
  const [twilioConfigured, setTwilioConfigured] = useState(false);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [savingRecord, setSavingRecord] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadHistory = useCallback(() => {
    apiFetch("/api/payments/")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setHistory(data.payments || []);
        setTwilioConfigured(Boolean(data.twilio_configured));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    apiFetch("/api/settings/rates/")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setDefaultRates({
          supplier: data.supplier_rate_per_fat ?? 8.0,
          distributor: data.distributor_rate_per_fat ?? 9.5,
          currency: data.currency_symbol || "₹",
        });
        setTwilioConfigured(Boolean(data.twilio_configured));
      })
      .catch(() => {});

    loadHistory();
  }, [loadHistory]);

  const handleTypeChange = (newType) => {
    setFeedback(null);
    setPreview(null);
    const suggestedRate =
      newType === "supplier"
        ? String(defaultRates.supplier)
        : newType === "distributor"
        ? String(defaultRates.distributor)
        : "";
    setFormData((prev) => ({
      ...prev,
      type: newType,
      rate_per_fat: suggestedRate,
    }));
  };

  const handleChange = (e) => {
    setFeedback(null);
    setPreview(null);
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validateDates = () => {
    if (formData.end_date < formData.start_date) {
      setFeedback({
        type: "error",
        text: "End date must be on or after start date.",
      });
      return false;
    }
    return true;
  };

  const handlePreview = async (e) => {
    e.preventDefault();
    if (!validateDates()) return;

    setLoadingPreview(true);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/preview-payment/", {
        method: "POST",
        body: JSON.stringify({
          unique_id: formData.name.trim(),
          role: formData.type,
          start_date: formData.start_date,
          end_date: formData.end_date,
          rate_per_fat: formData.rate_per_fat || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPreview(null);
        setFeedback({ type: "error", text: data.error || "Preview failed." });
      } else {
        setPreview(data);
        setMessageDraft(data.message_text || "");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Could not reach backend server.",
      });
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!validateDates()) return;
    setDownloadingPdf(true);
    setFeedback(null);

    try {
      const endpoint =
        formData.type === "supplier"
          ? "/api/generate-supplier-payment/"
          : "/api/generate-distributor-payment/";

      const response = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify({
          unique_id: formData.name.trim(),
          start_date: formData.start_date,
          end_date: formData.end_date,
          rate_per_fat: formData.rate_per_fat || undefined,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to generate payment PDF.");
      }

      const blob = await response.blob();
      const pdfUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = pdfUrl;
      link.download = `${formData.type}_payment_${formData.name.trim()}.pdf`;
      link.click();
      window.URL.revokeObjectURL(pdfUrl);

      setFeedback({
        type: "success",
        text: "Payment PDF generated and download started.",
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleSaveRecord = async (statusVal, alsoOpenWhatsApp = false, sendSms = false) => {
    if (!validateDates()) return;
    setSavingRecord(true);
    setFeedback(null);

    try {
      const res = await apiFetch("/api/payments/record/", {
        method: "POST",
        body: JSON.stringify({
          unique_id: formData.name.trim(),
          role: formData.type,
          start_date: formData.start_date,
          end_date: formData.end_date,
          rate_per_fat: formData.rate_per_fat || undefined,
          status: statusVal,
          send_sms: sendSms,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to save payment record.",
        });
        return;
      }

      const savedId = data.payment?.id;
      if (alsoOpenWhatsApp && savedId) {
        await deliverMessageForRecord(savedId, "whatsapp", messageDraft);
      } else {
        setFeedback({
          type: "success",
          text:
            statusVal === "paid"
              ? "Payment recorded and marked as Paid."
              : "Payment statement saved as Pending.",
        });
      }
      loadHistory();
    } catch {
      setFeedback({ type: "error", text: "Could not save payment record." });
    } finally {
      setSavingRecord(false);
    }
  };

  const deliverMessageForRecord = async (paymentId, mode = "auto", customText = "") => {
    setFeedback(null);
    try {
      const res = await apiFetch(`/api/payments/${paymentId}/send-message/`, {
        method: "POST",
        body: JSON.stringify({ channel: mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Failed to prepare payment message.",
        });
        return;
      }

      if (data.sent_automatically) {
        setFeedback({ type: "success", text: data.message });
      } else {
        const textToUse = customText || data.message_text || "";
        const baseWa = data.whatsapp_url || "";
        const targetUrl =
          customText && baseWa
            ? `${baseWa.split("?")[0]}?text=${encodeURIComponent(textToUse)}`
            : baseWa;

        if (targetUrl) {
          window.open(targetUrl, "_blank", "noopener,noreferrer");
          setFeedback({
            type: "success",
            text: "Opened WhatsApp with pre-filled payment bill and marked message as delivered.",
          });
        } else {
          setFeedback({
            type: "error",
            text: "Customer phone number could not be formatted for WhatsApp.",
          });
        }
      }
      loadHistory();
    } catch {
      setFeedback({ type: "error", text: "Error delivering message." });
    }
  };

  const handleMarkPaid = async (paymentId) => {
    setFeedback(null);
    try {
      const res = await apiFetch(`/api/payments/${paymentId}/mark-paid/`, {
        method: "POST",
      });
      if (res.ok) {
        setFeedback({ type: "success", text: "Payment marked as Paid." });
        loadHistory();
      }
    } catch {
      setFeedback({ type: "error", text: "Failed to update payment status." });
    }
  };

  const handleCopyMessage = async () => {
    if (!messageDraft) return;
    try {
      await navigator.clipboard.writeText(messageDraft);
      setFeedback({ type: "success", text: "Payment message copied to clipboard." });
    } catch {
      setFeedback({ type: "error", text: "Unable to copy message." });
    }
  };

  return (
    <AppLayout
      title="Payments, PDFs & Messaging"
      subtitle="Preview itemized bills, export PDFs, track settlements, and notify customers"
      backTo="/dashboard"
    >
      <div className="form-card" style={{ maxWidth: 680 }}>
        <div className="form-card-header">
          <h2>Calculate &amp; Generate Payment Statement</h2>
          <p>Select customer, billing role, period, and rate per fat unit.</p>
        </div>

        <form className="modern-form" onSubmit={handlePreview}>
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
            id="payment-id"
            label="Customer"
            value={formData.name}
            onChange={(val) => {
              setFeedback(null);
              setPreview(null);
              setFormData((prev) => ({ ...prev, name: val }));
            }}
          />

          <div className="form-row">
            <div className="field">
              <label htmlFor="payment-type">Payment For</label>
              <select
                id="payment-type"
                className="input-control"
                name="type"
                value={formData.type}
                onChange={(e) => handleTypeChange(e.target.value)}
                required
              >
                <option value="">Select Type</option>
                <option value="supplier">Supplier</option>
                <option value="distributor">Distributor</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="payment-rate">
                Rate per Fat Unit ({defaultRates.currency})
              </label>
              <input
                id="payment-rate"
                className="input-control"
                type="number"
                step="0.1"
                min="0.1"
                name="rate_per_fat"
                value={formData.rate_per_fat}
                onChange={handleChange}
                placeholder="Auto from Settings"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="payment-start">Start Date</label>
              <input
                id="payment-start"
                className="input-control"
                type="date"
                name="start_date"
                value={formData.start_date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="payment-end">End Date</label>
              <input
                id="payment-end"
                className="input-control"
                type="date"
                name="end_date"
                value={formData.end_date}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loadingPreview}
            className="btn btn-primary"
          >
            <SearchIcon size={17} />
            <span>
              {loadingPreview ? "Calculating..." : "Preview Bill & Message"}
            </span>
          </button>
        </form>
      </div>

      {preview && (
        <section
          className="surface-card"
          style={{ marginTop: 24, maxWidth: 900, marginInline: "auto" }}
        >
          <div className="table-toolbar">
            <div>
              <h3 style={{ margin: 0, fontSize: "1.12rem" }}>
                {preview.customer_name} ({preview.unique_id}) —{" "}
                {preview.role === "supplier" ? "Supplier" : "Distributor"} Bill
              </h3>
              <p style={{ margin: "3px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Period: {preview.start_date} to {preview.end_date} • Rate:{" "}
                {preview.currency_symbol}
                {preview.rate_per_fat}/fat • Phone: {preview.phone}
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", display: "block" }}>
                Gross: {preview.currency_symbol}
                {preview.grand_total.toFixed(2)}
                {preview.total_advances > 0
                  ? ` • Less Advances: -${preview.currency_symbol}${preview.total_advances.toFixed(2)}`
                  : ""}
              </span>
              <strong style={{ fontSize: "1.5rem", color: "var(--brand-600)" }}>
                Net Payable: {preview.currency_symbol}
                {(preview.net_payable ?? preview.grand_total).toFixed(2)}
              </strong>
            </div>
          </div>

          {preview.advances?.length > 0 && (
            <div className="alert alert-success" style={{ marginBottom: 16 }}>
              <strong>Advances / Deductions applied ({preview.advances.length}):</strong>{" "}
              {preview.advances
                .map(
                  (a) =>
                    `${a.date} (${a.note || "Advance"}: -${preview.currency_symbol}${Number(a.amount).toFixed(2)})`
                )
                .join(", ")}
            </div>
          )}

          {preview.overlapping_paid_exists && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              Heads up: A bill marked <strong>Paid</strong> already overlaps this
              date range for {preview.customer_name}.
            </div>
          )}

          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>AM Qty (L)</th>
                  <th>AM Fat %</th>
                  <th>AM Amount</th>
                  <th>PM Qty (L)</th>
                  <th>PM Fat %</th>
                  <th>PM Amount</th>
                </tr>
              </thead>
              <tbody>
                {preview.payment_data.map((row) => (
                  <tr key={row.date}>
                    <td>{row.date}</td>
                    <td>{row.am.quantity}</td>
                    <td>{row.am.fat}</td>
                    <td>
                      {preview.currency_symbol}
                      {Number(row.am.amount).toFixed(2)}
                    </td>
                    <td>{row.pm.quantity}</td>
                    <td>{row.pm.fat}</td>
                    <td>
                      {preview.currency_symbol}
                      {Number(row.pm.amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 20,
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              disabled={downloadingPdf}
              onClick={handleDownloadPDF}
            >
              <DownloadIcon size={16} />
              <span>{downloadingPdf ? "Generating PDF..." : "Download PDF"}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={savingRecord}
              onClick={() => handleSaveRecord("pending", false)}
            >
              <span>Save as Pending Bill</span>
            </button>

            <button
              type="button"
              className="btn btn-primary"
              disabled={savingRecord}
              onClick={() => handleSaveRecord("paid", false)}
            >
              <CheckIcon size={16} />
              <span>Mark as Paid &amp; Save</span>
            </button>
          </div>

          <div
            style={{
              borderTop: "1px solid var(--border-subtle)",
              paddingTop: 18,
            }}
          >
            <h4 style={{ margin: "0 0 8px", fontSize: "0.95rem" }}>
              Direct Payment Message to {preview.customer_name} ({preview.phone})
            </h4>
            <textarea
              className="input-control"
              rows={7}
              value={messageDraft}
              onChange={(e) => setMessageDraft(e.target.value)}
              style={{ resize: "vertical", marginBottom: 12 }}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                disabled={savingRecord}
                onClick={() => handleSaveRecord("pending", true)}
              >
                <MessageIcon size={16} />
                <span>Save Bill &amp; Send via WhatsApp</span>
              </button>

              {twilioConfigured && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={savingRecord}
                  onClick={() => handleSaveRecord("pending", false, true)}
                >
                  <MessageIcon size={16} />
                  <span>Save &amp; Auto-Send SMS</span>
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCopyMessage}
              >
                <CopyIcon size={16} />
                <span>Copy Message</span>
              </button>
            </div>
          </div>
        </section>
      )}

      <section
        className="surface-card"
        style={{ marginTop: 28, maxWidth: 1080, marginInline: "auto" }}
      >
        <div className="table-toolbar" style={{ marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
              Payment History &amp; Delivery Log
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--text-muted)" }}>
              Track settled vs. pending statements and whether the customer message was delivered
            </p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="empty-state">
            No saved payment records yet. Preview a bill above and click Save.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Role</th>
                  <th>Period</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Message</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600 }}>
                      {item.customer_name}{" "}
                      <span className="id-badge">{item.unique_id}</span>
                    </td>
                    <td style={{ textTransform: "capitalize" }}>{item.role}</td>
                    <td>
                      {item.start_date} → {item.end_date}
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {defaultRates.currency}
                      {Number(item.net_total ?? item.grand_total).toFixed(2)}
                      {item.advance_deducted > 0 && (
                        <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", fontWeight: 500 }}>
                          Gross {defaultRates.currency}
                          {Number(item.grand_total).toFixed(2)} − {defaultRates.currency}
                          {Number(item.advance_deducted).toFixed(2)} adv
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`lookup-pill ${
                          item.status === "paid" ? "" : "is-warning"
                        }`}
                      >
                        {item.status === "paid" ? "Paid" : "Pending"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`lookup-pill ${
                          item.message_delivered ? "" : "is-muted"
                        }`}
                      >
                        {item.message_delivered
                          ? `Delivered (${item.delivery_channel || "sent"})`
                          : "Not sent"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 8 }}>
                        {item.status !== "paid" && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleMarkPaid(item.id)}
                          >
                            <CheckIcon size={14} />
                            <span>Mark Paid</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => deliverMessageForRecord(item.id)}
                        >
                          <MessageIcon size={14} />
                          <span>Send Message</span>
                        </button>
                      </div>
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
}

export default Payments;
