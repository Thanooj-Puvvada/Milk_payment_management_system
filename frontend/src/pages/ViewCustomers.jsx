import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "../api";
import API_BASE_URL from "../config";
import AppLayout from "../components/AppLayout";
import { CheckIcon, EditIcon, PlusIcon, SearchIcon, TrashIcon } from "../components/Icons";

const ViewCustomers = () => {
  const [customers, setCustomers] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "" });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/api/view-customers/`)
      .then((response) => {
        setCustomers(response.data.customers || []);
      })
      .catch(() => {
        setFeedback({
          type: "error",
          text: "Could not load customers from the server.",
        });
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const startEdit = (customer) => {
    setConfirmDeleteId(null);
    setEditingId(customer.unique_id);
    setEditForm({ name: customer.name, phone: customer.phone });
  };

  const handleSaveEdit = async (unique_id) => {
    setFeedback(null);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/update-customer/`, {
        unique_id,
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
      });
      setCustomers((prev) =>
        prev.map((c) =>
          c.unique_id === unique_id
            ? { ...c, name: editForm.name.trim(), phone: editForm.phone.trim() }
            : c
        )
      );
      setEditingId(null);
      setFeedback({
        type: "success",
        text: res.data?.message || "Customer updated successfully.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.error || "Failed to update customer.",
      });
    }
  };

  const handleDelete = (unique_id) => {
    setFeedback(null);
    axios
      .post(`${API_BASE_URL}/api/remove-customer/`, { unique_id })
      .then(() => {
        setCustomers((prev) => prev.filter((c) => c.unique_id !== unique_id));
        setConfirmDeleteId(null);
        setFeedback({
          type: "success",
          text: `Customer ${unique_id} and associated history removed.`,
        });
      })
      .catch(() => {
        setFeedback({
          type: "error",
          text: `Failed to remove customer ${unique_id}.`,
        });
      });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        String(c.unique_id).toLowerCase().includes(q) ||
        String(c.name).toLowerCase().includes(q) ||
        String(c.phone).toLowerCase().includes(q)
    );
  }, [customers, query]);

  return (
    <AppLayout
      title="Customer Directory"
      subtitle="Search, edit contact numbers, or remove inactive accounts"
      backTo="/customers"
    >
      <div className="surface-card">
        <div className="table-toolbar">
          <div className="search-box">
            <SearchIcon size={16} />
            <input
              className="input-control"
              type="text"
              placeholder="Search by ID, name, or phone..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <Link to="/add-customers" className="btn btn-primary btn-sm">
            <PlusIcon size={16} />
            <span>Add Customer</span>
          </Link>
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
          <div className="empty-state">Loading customer directory...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            {customers.length === 0
              ? "No customers registered yet."
              : "No customers match your search."}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Unique ID</th>
                  <th>Name</th>
                  <th>Phone</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((customer) => {
                  const isEditing = editingId === customer.unique_id;
                  const isConfirmingDelete =
                    confirmDeleteId === customer.unique_id;

                  return (
                    <tr key={customer.unique_id}>
                      <td>
                        <span className="id-badge">{customer.unique_id}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        {isEditing ? (
                          <input
                            className="input-control"
                            type="text"
                            value={editForm.name}
                            onChange={(e) =>
                              setEditForm({ ...editForm, name: e.target.value })
                            }
                          />
                        ) : (
                          customer.name
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            className="input-control"
                            type="text"
                            value={editForm.phone}
                            onChange={(e) =>
                              setEditForm({ ...editForm, phone: e.target.value })
                            }
                          />
                        ) : (
                          customer.phone
                        )}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {isEditing ? (
                          <div style={{ display: "inline-flex", gap: 8 }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleSaveEdit(customer.unique_id)}
                            >
                              <CheckIcon size={14} />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : isConfirmingDelete ? (
                          <div style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                            <span style={{ fontSize: "0.78rem", color: "var(--danger-600)", fontWeight: 600 }}>
                              Delete all history?
                            </span>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(customer.unique_id)}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: "inline-flex", gap: 8 }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => startEdit(customer)}
                            >
                              <EditIcon size={14} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(customer.unique_id);
                              }}
                            >
                              <TrashIcon size={14} />
                              <span>Remove</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default ViewCustomers;
