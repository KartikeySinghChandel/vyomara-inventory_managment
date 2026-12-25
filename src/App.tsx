import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { InventoryProvider } from './store/inventoryStore';
import { AuthProvider, useAuth } from './store/authStore';
import { Layout } from './components/Layout';
import { AccessRestricted } from './components/AccessRestricted';
import { LoginPage } from './pages/LoginPage';
import { LandingPage } from './pages/LandingPage';
import { PanelsPage } from './pages/PanelsPage';
import { DashboardPage } from './pages/DashboardPage';
import { ItemsPage } from './pages/ItemsPage';
import { GodownsPage } from './pages/GodownsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { PurchaseOrdersPage } from './pages/PurchaseOrdersPage';
import { BatchesPage } from './pages/BatchesPage';
import { ManufacturingPage } from './pages/ManufacturingPage';
import { BarcodesPage } from './pages/BarcodesPage';
import { PartiesPage } from './pages/PartiesPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const ProtectedRoute: React.FC<{ path: string; children: React.ReactNode }> = ({
  path,
  children,
}) => {
  const { session, canAccess } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  return <Layout>{canAccess(path) ? children : <AccessRestricted />}</Layout>;
};

const PublicOnly: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session } = useAuth();
  if (session) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const RootRoute: React.FC = () => {
  const { session, canAccess } = useAuth();
  if (!session) return <LandingPage />;
  return <Layout>{canAccess('/') ? <DashboardPage /> : <AccessRestricted />}</Layout>;
};

const AppRoutes: React.FC = () => (
  <Routes>
    {/* Public landing page also reachable directly at /home */}
    <Route path="/home" element={<LandingPage />} />

    {/* Single unified login page — no panel selector shown */}
    <Route
      path="/login"
      element={
        <PublicOnly>
          <LoginPage />
        </PublicOnly>
      }
    />
    {/* Redirect legacy panel login URLs to the single unified login */}
    <Route path="/login/*" element={<Navigate to="/login" replace />} />

    {/* Root shows Landing Page when logged out, Dashboard when logged in */}
    <Route path="/" element={<RootRoute />} />
    <Route path="/items" element={<ProtectedRoute path="/items"><ItemsPage /></ProtectedRoute>} />
    <Route path="/godowns" element={<ProtectedRoute path="/godowns"><GodownsPage /></ProtectedRoute>} />
    <Route path="/transactions" element={<ProtectedRoute path="/transactions"><TransactionsPage /></ProtectedRoute>} />
    <Route path="/purchase-orders" element={<ProtectedRoute path="/purchase-orders"><PurchaseOrdersPage /></ProtectedRoute>} />
    <Route path="/batches" element={<ProtectedRoute path="/batches"><BatchesPage /></ProtectedRoute>} />
    <Route path="/manufacturing" element={<ProtectedRoute path="/manufacturing"><ManufacturingPage /></ProtectedRoute>} />
    <Route path="/barcodes" element={<ProtectedRoute path="/barcodes"><BarcodesPage /></ProtectedRoute>} />
    <Route path="/parties" element={<ProtectedRoute path="/parties"><PartiesPage /></ProtectedRoute>} />
    <Route path="/reports" element={<ProtectedRoute path="/reports"><ReportsPage /></ProtectedRoute>} />
    <Route path="/settings" element={<ProtectedRoute path="/settings"><SettingsPage /></ProtectedRoute>} />
    <Route path="/panels" element={<ProtectedRoute path="/panels"><PanelsPage /></ProtectedRoute>} />

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export function App() {
  return (
    <AuthProvider>
      <InventoryProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </InventoryProvider>
    </AuthProvider>
  );
}

export default App;
