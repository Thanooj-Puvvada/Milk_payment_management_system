import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  ArrowLeftIcon,
  DashboardIcon,
  FileTextIcon,
  GridIcon,
  LogoutIcon,
  MenuIcon,
  MilkIcon,
  PackageIcon,
  SearchIcon,
  SettingsIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
} from "./Icons";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: DashboardIcon, matchPrefixes: ["/dashboard"] },
  { to: "/bulk-entry", label: "Bulk Entry", icon: GridIcon, matchPrefixes: ["/bulk-entry"] },
  { to: "/customers", label: "Customers", icon: UsersIcon, matchPrefixes: ["/customers", "/add-customers", "/view-customers"] },
  { to: "/suppliers", label: "Suppliers", icon: PackageIcon, matchPrefixes: ["/suppliers", "/add_supplier", "/remove_supplier"] },
  { to: "/distributors", label: "Distributors", icon: TruckIcon, matchPrefixes: ["/distributors", "/add-distributor", "/remove-distributor"] },
  { to: "/advances", label: "Advances", icon: WalletIcon, matchPrefixes: ["/advances"] },
  { to: "/view-details", label: "View Records", icon: SearchIcon, matchPrefixes: ["/view-details", "/view-by-name", "/view-by-date"] },
  { to: "/payments", label: "Payments", icon: FileTextIcon, matchPrefixes: ["/payments"] },
  { to: "/settings", label: "Settings & Rates", icon: SettingsIcon, matchPrefixes: ["/settings"] },
];

const AppLayout = ({ title, subtitle, backTo, backLabel = "Back", children }) => {
  const { logout, username } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`app-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-badge">
            <MilkIcon size={20} />
          </div>
          <div className="brand-copy">
            <span className="brand-title">DairyFlow</span>
            <span className="brand-sub">MPMS Admin</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, matchPrefixes }) => {
            const active = matchPrefixes.some((prefix) => pathname.startsWith(prefix));
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`sidebar-link ${active ? "is-active" : ""}`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">
              {(username || "A").charAt(0).toUpperCase()}
            </div>
            <div className="user-meta">
              <span className="user-name">{username || "Admin"}</span>
              <span className="user-role">Dairy Manager</span>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-logout"
            onClick={logout}
          >
            <LogoutIcon size={17} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label="Toggle navigation menu"
            >
              <MenuIcon size={20} />
            </button>
            <div>
              {title && <h1 className="page-title">{title}</h1>}
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="topbar-actions">
            {backTo !== false && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleBack}
              >
                <ArrowLeftIcon size={15} />
                <span>{backLabel}</span>
              </button>
            )}
          </div>
        </header>

        <main className="app-content">{children}</main>
      </div>
    </div>
  );
};

export default AppLayout;
