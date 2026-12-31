import React, { useEffect, useState } from "react";
import { apiFetch, setAuthSession, getStoredUsername } from "../api";
import AppLayout from "../components/AppLayout";

const Settings = () => {
  const [rates, setRates] = useState({
    business_name: "Milk Payment Management System",
    currency_symbol: "₹",
    supplier_rate_per_fat: "8.0",
    distributor_rate_per_fat: "9.5",
  });
  const [twilioConfigured, setTwilioConfigured] = useState(false);
  const [savingRates, setSavingRates] = useState(false);
  const [ratesFeedback, setRatesFeedback] = useState(null);

  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [savingPass, setSavingPass] = useState(false);
  const [passFeedback, setPassFeedback] = useState(null);

  useEffect(() => {
    apiFetch("/api/settings/rates/")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setRates({
          business_name: data.business_name || "Milk Payment Management System",
          currency_symbol: data.currency_symbol || "₹",
          supplier_rate_per_fat: String(data.supplier_rate_per_fat ?? 8.0),
          distributor_rate_per_fat: String(data.distributor_rate_per_fat ?? 9.5),
        });
        setTwilioConfigured(Boolean(data.twilio_configured));
      })
      .catch(() => {});
  }, []);

  const handleSaveRates = async (e) => {
    e.preventDefault();
    setSavingRates(true);
    setRatesFeedback(null);

    try {
      const res = await apiFetch("/api/settings/rates/", {
        method: "POST",
        body: JSON.stringify({
          business_name: rates.business_name,
          currency_symbol: rates.currency_symbol,
          supplier_rate_per_fat: parseFloat(rates.supplier_rate_per_fat),
          distributor_rate_per_fat: parseFloat(rates.distributor_rate_per_fat),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setRatesFeedback({
          type: "success",
          text: data.message || "Billing rates updated.",
        });
      } else {
        setRatesFeedback({
          type: "error",
          text: data.error || "Failed to save settings.",
        });
      }
    } catch {
      setRatesFeedback({
        type: "error",
        text: "Could not reach backend server.",
      });
    } finally {
      setSavingRates(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassFeedback(null);

    if (passwords.new_password !== passwords.confirm_password) {
      setPassFeedback({
        type: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }

    setSavingPass(true);
    try {
      const res = await apiFetch("/api/auth/change-password/", {
        method: "POST",
        body: JSON.stringify({
          current_password: passwords.current_password,
          new_password: passwords.new_password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        if (data.token) {
          setAuthSession(data.token, getStoredUsername());
        }
        setPassFeedback({
          type: "success",
          text: data.message || "Password changed successfully.",
        });
        setPasswords({
          current_password: "",
          new_password: "",
          confirm_password: "",
        });
      } else {
        setPassFeedback({
          type: "error",
          text: data.error || "Failed to change password.",
        });
      }
    } catch {
      setPassFeedback({
        type: "error",
        text: "Could not reach backend server.",
      });
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <AppLayout
      title="Settings & Billing Rates"
      subtitle="Configure default fat rates, dairy branding, messaging status, and admin password"
      backTo="/dashboard"
    >
      <div className="action-grid" style={{ alignItems: "start" }}>
        <div className="form-card" style={{ margin: 0, maxWidth: "100%" }}>
          <div className="form-card-header">
            <h2>Dairy Rates &amp; Branding</h2>
            <p>
              Formula used in billing: Rate × Quantity (L) × Fat %.
            </p>
          </div>

          <form className="modern-form" onSubmit={handleSaveRates}>
            {ratesFeedback && (
              <div
                className={`alert ${
                  ratesFeedback.type === "success"
                    ? "alert-success"
                    : "alert-error"
                }`}
              >
                {ratesFeedback.text}
              </div>
            )}

            <div className="field">
              <label htmlFor="business-name">Dairy / Business Name</label>
              <input
                id="business-name"
                className="input-control"
                type="text"
                value={rates.business_name}
                onChange={(e) =>
                  setRates({ ...rates, business_name: e.target.value })
                }
                required
              />
            </div>

            <div className="form-row">
              <div className="field">
                <label htmlFor="supplier-rate">Supplier Rate / Fat</label>
                <input
                  id="supplier-rate"
                  className="input-control"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={rates.supplier_rate_per_fat}
                  onChange={(e) =>
                    setRates({ ...rates, supplier_rate_per_fat: e.target.value })
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="distributor-rate">Distributor Rate / Fat</label>
                <input
                  id="distributor-rate"
                  className="input-control"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={rates.distributor_rate_per_fat}
                  onChange={(e) =>
                    setRates({
                      ...rates,
                      distributor_rate_per_fat: e.target.value,
                    })
                  }
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="currency-symbol">Currency Symbol</label>
              <input
                id="currency-symbol"
                className="input-control"
                type="text"
                maxLength={5}
                value={rates.currency_symbol}
                onChange={(e) =>
                  setRates({ ...rates, currency_symbol: e.target.value })
                }
                required
              />
            </div>

            <div className={`lookup-pill ${twilioConfigured ? "" : "is-muted"}`}>
              {twilioConfigured
                ? "Auto-SMS enabled via Twilio environment variables"
                : "WhatsApp direct links active (set TWILIO_* env vars to enable auto-SMS)"}
            </div>

            <button
              type="submit"
              disabled={savingRates}
              className="btn btn-primary"
            >
              {savingRates ? "Saving..." : "Save Billing Settings"}
            </button>
          </form>
        </div>

        <div className="form-card" style={{ margin: 0, maxWidth: "100%" }}>
          <div className="form-card-header">
            <h2>Change Admin Password</h2>
            <p>Update the password for your active backend user account.</p>
          </div>

          <form className="modern-form" onSubmit={handleChangePassword}>
            {passFeedback && (
              <div
                className={`alert ${
                  passFeedback.type === "success"
                    ? "alert-success"
                    : "alert-error"
                }`}
              >
                {passFeedback.text}
              </div>
            )}

            <div className="field">
              <label htmlFor="current-pass">Current Password</label>
              <input
                id="current-pass"
                className="input-control"
                type="password"
                value={passwords.current_password}
                onChange={(e) =>
                  setPasswords({ ...passwords, current_password: e.target.value })
                }
                required
              />
            </div>

            <div className="field">
              <label htmlFor="new-pass">New Password (min 6 chars)</label>
              <input
                id="new-pass"
                className="input-control"
                type="password"
                minLength={6}
                value={passwords.new_password}
                onChange={(e) =>
                  setPasswords({ ...passwords, new_password: e.target.value })
                }
                required
              />
            </div>

            <div className="field">
              <label htmlFor="confirm-pass">Confirm New Password</label>
              <input
                id="confirm-pass"
                className="input-control"
                type="password"
                minLength={6}
                value={passwords.confirm_password}
                onChange={(e) =>
                  setPasswords({ ...passwords, confirm_password: e.target.value })
                }
                required
              />
            </div>

            <button
              type="submit"
              disabled={savingPass}
              className="btn btn-primary"
            >
              {savingPass ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
};

export default Settings;
