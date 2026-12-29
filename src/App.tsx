import React, { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ui/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import { BackupRestorePage } from './pages/BackupRestorePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { LoginPage } from './pages/LoginPage';
import { LogsPage } from './pages/LogsPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { NewAssetPage } from './pages/NewAssetPage';
import { ScanQrPage } from './pages/ScanQrPage';
import { UsersPage } from './pages/UsersPage';
import type { PageRoute } from './types';

const AppShell: React.FC = () => {
  const { currentUser, isAdmin, canInputEdit } = useApp();
  const [page, setPage] = useState<PageRoute>('dashboard');

  useEffect(() => {
    if (
      !isAdmin &&
      (page === 'categories' || page === 'departments' || page === 'users' || page === 'backup')
    ) {
      setPage('dashboard');
    } else if (!canInputEdit && page === 'new-asset') {
      setPage('dashboard');
    }
  }, [isAdmin, canInputEdit, page]);

  if (!currentUser) {
    return (
      <>
        <LoginPage />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
      <Layout currentPage={page} onNavigate={setPage}>
        {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
        {page === 'new-asset' && canInputEdit && <NewAssetPage onNavigate={setPage} />}
        {page === 'maintenance' && <MaintenancePage />}
        {page === 'scan' && <ScanQrPage />}
        {page === 'logs' && <LogsPage />}
        {page === 'categories' && isAdmin && <CategoriesPage />}
        {page === 'departments' && isAdmin && <DepartmentsPage />}
        {page === 'users' && isAdmin && <UsersPage />}
        {page === 'backup' && isAdmin && <BackupRestorePage />}
      </Layout>
      <ToastContainer />
    </>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
