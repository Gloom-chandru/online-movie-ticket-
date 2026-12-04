import React from 'react';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/navigation/Navbar';
import { TrailerModal } from '@/components/movie/TrailerModal';

export const MainLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--surface)] text-[var(--text-heading)]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <TrailerModal />
    </div>
  );
};
