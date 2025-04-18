import React from 'react';
import { Link } from 'react-router-dom';
import './Dashboard.css';

const Dashboard = () => {
  return (
    <div className="dashboard-container">
      {/* Top Navigation Bar */}
      <nav className="top-nav">
        <div className="nav-left">
          <span className="welcome-text">Welcome, Admin</span>
        </div>
        <div className="nav-right">
          <Link to="/login" className="logout">Logout</Link>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <section className="dashboard">
          <div className="dashboard-card">
            <h3>Customer Details</h3>
            <p>Manage customer information</p>
            <Link to="/customers">Go to Customer Records</Link>
          </div>

          <div className="dashboard-card">
            <h3>Supplier Records</h3>
            <p>Manage supplier data</p>
            <Link to="/suppliers">Go to Supplier Records</Link>
          </div>

          <div className="dashboard-card">
            <h3>Distributor Records</h3>
            <p>Manage distributor data</p>
            <Link to="/distributors">Go to Distributor Records</Link>
          </div>

          <div className="dashboard-card">
            <h3>View Details</h3>
            <p>View all records</p>
            <Link to="/view-details">View All Details</Link>
          </div>

          <div className="dashboard-card">
            <h3>Payments</h3>
            <p>Manage and view payments</p>
            <Link to="/payments">Go to Payments</Link>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
