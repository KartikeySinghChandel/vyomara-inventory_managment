import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { InventoryProvider } from './store/inventoryStore';
import { AuthProvider, useAuth } from './store/authStore';
import { Layout } from './components/Layout';
import { AccessRestricted } from './components/AccessRestricted';
import { LoginPortalPage, PanelLoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ItemsPage } from './pages/ItemsPage';
import { GodownsPage } from './pages/GodownsPage';
import { TransactionsPage } from './pages/TransactionsPage';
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

const AppRoutes: React.FC = () => (
  <Routes>
    {/* Unified Panel Selection + Dedicated Login Pages for Each Panel */}
    <Route
      path="/login"
      element={
        <PublicOnly>
          <LoginPortalPage />
        </PublicOnly>
      }
    />
    <Route path="/login/admin" element={<PanelLoginPage role="admin" />} />
    <Route path="/login/godown" element={<PanelLoginPage role="godown" />} />
    <Route path="/login/billing" element={<PanelLoginPage role="billing" />} />
    <Route path="/login/manufacturing" element={<PanelLoginPage role="manufacturing" />} />

    {/* Protected Application Modules */}
    <Route path="/" element={<ProtectedRoute path="/"><DashboardPage /></ProtectedRoute>} />
    <Route path="/items" element={<ProtectedRoute path="/items"><ItemsPage /></ProtectedRoute>} />
    <Route path="/godowns" element={<ProtectedRoute path="/godowns"><GodownsPage /></ProtectedRoute>} />
    <Route path="/transactions" element={<ProtectedRoute path="/transactions"><TransactionsPage /></ProtectedRoute>} />
    <Route path="/batches" element={<ProtectedRoute path="/batches"><BatchesPage /></ProtectedRoute>} />
    <Route path="/manufacturing" element={<ProtectedRoute path="/manufacturing"><ManufacturingPage /></ProtectedRoute>} />
    <Route path="/barcodes" element={<ProtectedRoute path="/barcodes"><BarcodesPage /></ProtectedRoute>} />
    <Route path="/parties" element={<ProtectedRoute path="/parties"><PartiesPage /></ProtectedRoute>} />
    <Route path="/reports" element={<ProtectedRoute path="/reports"><ReportsPage /></ProtectedRoute>} />
    <Route path="/settings" element={<ProtectedRoute path="/settings"><SettingsPage /></ProtectedRoute>} />

    {/* Fallback */}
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
