// src/layouts/PromoterLayout.jsx
import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import Footer from '../components/layout/Footer';
import { USER_ROLES } from '../utils/constants';

export const PromoterLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <Navbar />
      <div className="flex-1 flex w-full">
        <Sidebar roleOverride={USER_ROLES.PROMOTER} />
        <main className="flex-1 min-w-0 p-6 lg:p-8 overflow-y-auto animate-fade-in">
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default PromoterLayout;
