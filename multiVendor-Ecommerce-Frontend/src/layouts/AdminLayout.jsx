// src/layouts/AdminLayout.jsx
import React, { useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import AdminSidebar from '../components/layout/AdminSidebar';
import AdminHeader from '../components/layout/AdminHeader';
import ErrorBoundary from '../components/common/ErrorBoundary';

export const AdminLayout = () => {
  const location = useLocation();

  // Auth Protection: If not logged in as Admin, redirect cleanly to /auth/admin/login
  const adminToken = localStorage.getItem('admin_token');
  const isAdminAuth = Boolean(adminToken);

  if (!isAdminAuth) {
    return <Navigate to="/auth/admin/login" replace state={{ from: location }} />;
  }

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  return (
    <div className="min-h-screen flex bg-[#F8F6F2] text-text-primary antialiased font-sans">
      {/* Luxury Sidebar matching User Panel Theme */}
      <AdminSidebar
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      {/* Main Content Area with Header */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <AdminHeader
          onToggleSidebar={() => setIsCollapsed(!isCollapsed)}
          onMobileToggle={() => setIsMobileOpen(!isMobileOpen)}
          globalSearch={globalSearch}
          setGlobalSearch={setGlobalSearch}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-7 pt-2.5 pb-6 overflow-y-auto">
          <ErrorBoundary>
            <Outlet context={{ globalSearch }} />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
