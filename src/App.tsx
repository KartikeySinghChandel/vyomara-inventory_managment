import React from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { InventoryProvider } from './store/inventoryStore';
import { Layout } from './components/Layout';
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

export function App() {
  return (
    <InventoryProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/items" element={<ItemsPage />} />
            <Route path="/godowns" element={<GodownsPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/batches" element={<BatchesPage />} />
            <Route path="/manufacturing" element={<ManufacturingPage />} />
            <Route path="/barcodes" element={<BarcodesPage />} />
            <Route path="/parties" element={<PartiesPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </Layout>
      </HashRouter>
    </InventoryProvider>
  );
}

export default App;
