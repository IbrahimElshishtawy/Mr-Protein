import React from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { BagDrawer } from './BagDrawer';
import { LiveSupportWidget } from '@/components/support/LiveSupportWidget';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-brand-canvas text-brand-brown">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <BagDrawer />
      <LiveSupportWidget />
    </div>
  );
}
