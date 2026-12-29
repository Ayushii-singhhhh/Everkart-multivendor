// src/layouts/AuthLayout.jsx
import React from 'react';
import { Outlet } from 'react-router-dom';

export const AuthLayout = () => {
  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center px-4 py-8 overflow-x-hidden bg-[#FF5A00] font-sans">
      {/* 
        RICH AMBIENT LUXURY CANVAS:
        - Deep Navy (#0A1128) & Warm Charcoal Ambient
        - Subtle Gold Lattice & Vignette
        - Soft Ambient Glows
      */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <img
          src="https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=2400&auto=format&fit=crop"
          alt="Vendora Marketplace Atmosphere"
          className="w-full h-full object-cover object-center opacity-20 filter brightness-90 contrast-125"
        />

        {/* Geometric Subtle Gold Lattice Pattern */}
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage: `radial-gradient(circle at 20px 20px, rgba(212, 175, 55, 0.45) 1.5px, transparent 0%), 
                              linear-gradient(to right, rgba(212, 175, 55, 0.08) 1px, transparent 1px), 
                              linear-gradient(to bottom, rgba(212, 175, 55, 0.08) 1px, transparent 1px)`,
            backgroundSize: '40px 40px, 40px 40px, 40px 40px',
          }}
        />

        {/* Dynamic Dark Luxury Vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A1128]/85 via-[#0A1128]/70 to-[#0A1128]/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(10,17,40,0.95)_100%)]" />

        {/* Subtle Ambient Gold & Navy Glow Orbs */}
        <div className="absolute top-1/4 left-1/4 w-[450px] h-[450px] rounded-full bg-[#D4AF37]/15 blur-[130px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-[#111C3D]/80 blur-[140px] pointer-events-none" />
        {/* Focused Center Ambient Aura for Silver Liquid Glass Diffusion */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full bg-gradient-to-tr from-slate-300/15 via-[#334155]/20 to-transparent blur-[100px] pointer-events-none" />
      </div>

      {/* Direct Centered Child Content */}
      <div className="relative z-10 w-full flex items-center justify-center animate-fade-in my-auto">
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
