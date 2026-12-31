import React from "react";
import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import AddCustomer from "./pages/AddCustomers";
import ViewCustomers from "./pages/ViewCustomers";
import Suppliers from "./pages/Suppliers";
import AddSupplier from './pages/AddSupplier';
import RemoveSupplier from './pages/RemoveSupplier';
import Distributors from "./pages/Distributors";
import AddDistributor from "./pages/AddDistributor";
import RemoveDistributor from "./pages/RemoveDistributor";
import ViewDetails from "./pages/ViewDetails";
import ViewByName from "./pages/ViewByName";
import ViewByDate from "./pages/ViewByDate";
import Payments from "./pages/Payments";
import Settings from "./pages/Settings";
import BulkEntry from "./pages/BulkEntry";
import Advances from "./pages/Advances";
import Home from "./pages/Home";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";

const App = () => {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/home" element={<Home />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/customers" element={<ProtectedRoute><Customers /></ProtectedRoute>} />
        <Route path="/add-customers" element={<ProtectedRoute><AddCustomer /></ProtectedRoute>} />
        <Route path="/view-customers" element={<ProtectedRoute><ViewCustomers /></ProtectedRoute>} />
        <Route path="/suppliers" element={<ProtectedRoute><Suppliers /></ProtectedRoute>} />
        <Route path="/add_supplier" element={<ProtectedRoute><AddSupplier /></ProtectedRoute>} />
        <Route path="/remove_supplier" element={<ProtectedRoute><RemoveSupplier /></ProtectedRoute>} />
        <Route path="/distributors" element={<ProtectedRoute><Distributors /></ProtectedRoute>} />
        <Route path="/add-distributor" element={<ProtectedRoute><AddDistributor /></ProtectedRoute>} />
        <Route path="/remove-distributor" element={<ProtectedRoute><RemoveDistributor /></ProtectedRoute>} />
        <Route path="/view-details" element={<ProtectedRoute><ViewDetails /></ProtectedRoute>} />
        <Route path="/view-by-name" element={<ProtectedRoute><ViewByName /></ProtectedRoute>} />
        <Route path="/view-by-date" element={<ProtectedRoute><ViewByDate /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute><Payments /></ProtectedRoute>} />
        <Route path="/bulk-entry" element={<ProtectedRoute><BulkEntry /></ProtectedRoute>} />
        <Route path="/advances" element={<ProtectedRoute><Advances /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      </Routes>
    </AuthProvider>
  );
};

export default App;
