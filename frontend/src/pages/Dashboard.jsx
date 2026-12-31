import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../context/AuthContext";
import AppLayout from "../components/AppLayout";
import {
  ArrowRightIcon,
  FileTextIcon,
  GridIcon,
  PackageIcon,
  SearchIcon,
  SettingsIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
} from "../components/Icons";

const DASHBOARD_MODULES = [
  {
    title: "Bulk Daily Entry",
    description: "Log an entire AM/PM session across all customers in one fast table.",
    to: "/bulk-entry",
    cta: "Open bulk grid",
    icon: GridIcon,
    tone: "teal",
  },
  {
    title: "Customer Records",
    description: "Register new dairy customers, edit contact numbers, or manage profiles.",
    to: "/customers",
    cta: "Manage customers",
    icon: UsersIcon,
    tone: "blue",
  },
  {
    title: "Supplier & Distributor",
    description: "Add or update single supplier collections and distributor dispatches.",
    to: "/suppliers",
    cta: "Supplier entries",
    icon: PackageIcon,
    tone: "amber",
  },
  {
    title: "Advances & Deductions",
    description: "Track cash advances or feed credits automatically subtracted from bills.",
    to: "/advances",
    cta: "Manage advances",
    icon: WalletIcon,
    tone: "violet",
  },
  {
    title: "Payments, PDFs & Messages",
    description: "Preview net bills, export PDFs, mark paid, and send WhatsApp/SMS.",
    to: "/payments",
    cta: "Open payments",
    icon: FileTextIcon,
    tone: "rose",
  },
  {
    title: "View Records & Settings",
    description: "Browse history, export CSV, or adjust fat rates and password.",
    to: "/view-details",
    cta: "Browse records",
    icon: SearchIcon,
    tone: "teal",
  },
];

const Dashboard = () => {
  const { username } = useAuth();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch("/api/dashboard-summary/")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setSummary(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const currency = summary?.rates?.currency_symbol || "₹";
  const trend = summary?.daily_trend || [];
  const maxLiters = Math.max(
    1,
    ...trend.map((d) => Math.max(d.supplier_liters, d.distributor_liters))
  );

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Live dairy operations, profit margin, and 7-day collection trends"
      backTo={false}
    >
      <section className="hero-banner">
        <div>
          <h2>Welcome back, {username || "Admin"}</h2>
          <p>
            {summary?.rates?.business_name || "Milk Payment Management System"} —
            Supplier: {currency}
            {summary?.rates?.supplier_rate_per_fat ?? "8"} / fat • Distributor:{" "}
            {currency}
            {summary?.rates?.distributor_rate_per_fat ?? "9.5"} / fat
          </p>
        </div>

        <div className="hero-stats" style={{ flexWrap: "wrap" }}>
          <div className="hero-stat">
            <span className="hero-stat-label">Customers</span>
            <span className="hero-stat-value">
              {summary ? summary.customer_count : "—"}
            </span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-label">Today Supplied</span>
            <span className="hero-stat-value">
              {summary ? `${summary.today_supplier_liters} L` : "—"}
            </span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-label">Today Margin</span>
            <span className="hero-stat-value">
              {summary ? `${currency}${summary.today_margin.toFixed(0)}` : "—"}
            </span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-label">Pending Bills</span>
            <span className="hero-stat-value">
              {summary
                ? `${summary.pending_payments_count} (${currency}${summary.pending_payments_total})`
                : "—"}
            </span>
          </div>
        </div>
      </section>

      {summary && (
        <section className="bento-grid" style={{ marginBottom: 24 }}>
          <div className="surface-card">
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
              7-Day Purchase Cost
            </span>
            <div style={{ fontSize: "1.55rem", fontWeight: 700, marginTop: 4 }}>
              {currency}
              {summary.week_supplier_cost.toFixed(2)}
            </div>
            <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              {summary.week_supplier_liters} L collected from suppliers
            </span>
          </div>

          <div className="surface-card">
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
              7-Day Sales Revenue
            </span>
            <div style={{ fontSize: "1.55rem", fontWeight: 700, marginTop: 4 }}>
              {currency}
              {summary.week_distributor_revenue.toFixed(2)}
            </div>
            <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              {summary.week_distributor_liters} L sold to distributors
            </span>
          </div>

          <div className="surface-card">
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
              7-Day Net Margin
            </span>
            <div
              style={{
                fontSize: "1.55rem",
                fontWeight: 700,
                marginTop: 4,
                color:
                  summary.week_margin >= 0
                    ? "var(--success-600)"
                    : "var(--danger-600)",
              }}
            >
              {summary.week_margin >= 0 ? "+" : ""}
              {currency}
              {summary.week_margin.toFixed(2)}
            </div>
            <span style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              Distributor revenue minus supplier cost
            </span>
          </div>
        </section>
      )}

      {trend.length > 0 && (
        <section className="surface-card" style={{ marginBottom: 24 }}>
          <div className="table-toolbar" style={{ marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
                7-Day Milk Flow &amp; Daily Margin
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: "0.84rem", color: "var(--text-muted)" }}>
                Supplied vs. Distributed liters per day
              </p>
            </div>
            <div style={{ display: "flex", gap: 12, fontSize: "0.82rem", fontWeight: 600 }}>
              <span style={{ color: "#0f766e" }}>■ Supplied (L)</span>
              <span style={{ color: "#2563eb" }}>■ Distributed (L)</span>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(60px, 1fr))",
              gap: 12,
              alignItems: "end",
              paddingTop: 12,
            }}
          >
            {trend.map((day) => {
              const supHeight = Math.max(
                4,
                Math.round((day.supplier_liters / maxLiters) * 110)
              );
              const distHeight = Math.max(
                4,
                Math.round((day.distributor_liters / maxLiters) * 110)
              );
              return (
                <div
                  key={day.date}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      height: 118,
                      display: "flex",
                      alignItems: "flex-end",
                      gap: 5,
                    }}
                    title={`Supplied: ${day.supplier_liters} L | Distributed: ${day.distributor_liters} L | Margin: ${currency}${day.margin}`}
                  >
                    <div
                      style={{
                        width: 14,
                        height: supHeight,
                        borderRadius: "5px 5px 0 0",
                        background: "#0f766e",
                      }}
                    />
                    <div
                      style={{
                        width: 14,
                        height: distHeight,
                        borderRadius: "5px 5px 0 0",
                        background: "#2563eb",
                      }}
                    />
                  </div>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>
                    {day.label}
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                    {day.supplier_liters}L / {day.distributor_liters}L
                  </span>
                  <span
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      color:
                        day.margin >= 0
                          ? "var(--success-600)"
                          : "var(--danger-600)",
                    }}
                  >
                    {day.margin >= 0 ? "+" : ""}
                    {currency}
                    {day.margin.toFixed(0)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="bento-grid" style={{ marginBottom: 24 }}>
        {DASHBOARD_MODULES.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="action-card">
              <div>
                <div className={`card-icon ${item.tone}`}>
                  <Icon size={22} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
              <span className="card-cta">
                <span>{item.cta}</span>
                <ArrowRightIcon size={15} />
              </span>
            </Link>
          );
        })}
      </section>

      {summary?.recent_entries?.length > 0 && (
        <section className="surface-card">
          <div className="table-toolbar" style={{ marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Recent Milk Entries</h3>
              <p style={{ margin: "2px 0 0", fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Latest supplier collections and distributor dispatches
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Link to="/distributors" className="btn btn-secondary btn-sm">
                <TruckIcon size={15} />
                <span>Distributors</span>
              </Link>
              <Link to="/settings" className="btn btn-secondary btn-sm">
                <SettingsIcon size={15} />
                <span>Rates</span>
              </Link>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Session</th>
                  <th>Quantity (L)</th>
                  <th>Fat (%)</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_entries.map((entry, idx) => (
                  <tr key={`${entry.type}-${entry.unique_id}-${entry.date}-${entry.session}-${idx}`}>
                    <td>
                      <span className="id-badge">{entry.type}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {entry.customer_name} ({entry.unique_id})
                    </td>
                    <td>{entry.date}</td>
                    <td>{entry.session}</td>
                    <td>{entry.quantity}</td>
                    <td>{entry.fat_percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AppLayout>
  );
};

export default Dashboard;
