import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PageLayout } from './components/layout/PageLayout';
import Dashboard from './pages/Dashboard';
import Stocks from './pages/Stocks';
import Maintenance from './pages/Maintenance';
import Sales from './pages/Sales';
import History from './pages/History';
import Notes from './pages/Notes';
import Appointments from './pages/Appointments';
import QRScanner from './pages/QRScanner';
import PublicSaleView from './pages/PublicSaleView';
import CustomerPortal from './pages/CustomerPortal';
import CustomerPortalPublic from './pages/CustomerPortalPublic';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  return currentUser ? <>{children}</> : <Navigate to="/login" />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useAuth();
  return !currentUser ? <>{children}</> : <Navigate to="/" />;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Sale View - No authentication required, no layout */}
      <Route path="/view/:saleId" element={<PublicSaleView />} />
      
      {/* Customer Portal - Public, no sidebar */}
      <Route path="/customer" element={<CustomerPortalPublic />} />
      
      {/* Public Routes - Only for business users */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><Signup /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />

      {/* Private Routes - Only for business users */}
      <Route path="/" element={<PrivateRoute><PageLayout><Dashboard /></PageLayout></PrivateRoute>} />
      <Route path="/products" element={<PrivateRoute><PageLayout><Stocks /></PageLayout></PrivateRoute>} />
      <Route path="/maintenance" element={<PrivateRoute><PageLayout><Maintenance /></PageLayout></PrivateRoute>} />
      <Route path="/sales" element={<PrivateRoute><PageLayout><Sales /></PageLayout></PrivateRoute>} />
      <Route path="/history" element={<PrivateRoute><PageLayout><History /></PageLayout></PrivateRoute>} />
      <Route path="/notes" element={<PrivateRoute><PageLayout><Notes /></PageLayout></PrivateRoute>} />
      <Route path="/appointments" element={<PrivateRoute><PageLayout><Appointments /></PageLayout></PrivateRoute>} />
      <Route path="/customer-admin" element={<PrivateRoute><PageLayout><CustomerPortal /></PageLayout></PrivateRoute>} />
      <Route path="/qr-scanner" element={<PrivateRoute><PageLayout><QRScanner /></PageLayout></PrivateRoute>} />
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </HashRouter>
  );
}
