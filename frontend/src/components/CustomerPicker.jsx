import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";

/**
 * Searchable customer ID picker backed by the customer directory.
 * Lets users either pick from existing customers or type an ID directly.
 */
const CustomerPicker = ({
  id = "customer-picker",
  label = "Customer",
  value,
  onChange,
  onCustomerSelect,
  required = true,
}) => {
  const [customers, setCustomers] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/view-customers/")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.customers)) {
          setCustomers(data.customers);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const matched = customers.find(
    (c) => c.unique_id.toLowerCase() === (value || "").trim().toLowerCase()
  );

  useEffect(() => {
    if (onCustomerSelect) {
      onCustomerSelect(matched || null);
    }
  }, [matched, onCustomerSelect]);

  const handleSelectChange = (e) => {
    onChange(e.target.value);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="form-row">
        <div className="field">
          <label htmlFor={`${id}-select`}>Select {label}</label>
          <select
            id={`${id}-select`}
            className="input-control"
            value={matched ? matched.unique_id : ""}
            onChange={handleSelectChange}
          >
            <option value="">
              {loaded ? "-- Choose from directory --" : "Loading customers..."}
            </option>
            {customers.map((c) => (
              <option key={c.unique_id} value={c.unique_id}>
                {c.unique_id} — {c.name} ({c.phone})
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={id}>Or Enter Unique ID</label>
          <input
            id={id}
            className="input-control"
            type="text"
            list={`${id}-datalist`}
            placeholder="e.g. C001"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            required={required}
          />
          <datalist id={`${id}-datalist`}>
            {customers.map((c) => (
              <option key={c.unique_id} value={c.unique_id}>
                {c.name} ({c.phone})
              </option>
            ))}
          </datalist>
        </div>
      </div>

      {value.trim() && (
        matched ? (
          <span className="lookup-pill">
            {matched.name} • {matched.phone}
          </span>
        ) : loaded ? (
          <span className="lookup-pill is-warning">
            Customer ID &quot;{value.trim()}&quot; not found in directory
          </span>
        ) : null
      )}
    </div>
  );
};

export default CustomerPicker;
