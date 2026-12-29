// src/pages/NotFound.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

export const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 space-y-4">
      <span className="font-serif text-8xl font-bold text-prime-gold/40">404</span>
      <h1 className="font-serif text-3xl font-bold text-prime-blue">Page Not Found</h1>
      <p className="text-xs text-text-secondary max-w-sm">
        The requested salon or administrative chamber does not exist or has been relocated to a private vault.
      </p>
      <Link to="/">
        <Button variant="gold" size="sm">
          Return to Storefront
        </Button>
      </Link>
    </div>
  );
};

export default NotFound;

