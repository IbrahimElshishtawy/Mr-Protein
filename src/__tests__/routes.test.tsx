import '@testing-library/jest-dom/vitest';
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { INITIAL_PRODUCTS } from '@/data/catalogDraft';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';
import { LegalPage } from '@/pages/LegalPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { SiteSettingsProvider } from '@/contexts/SiteSettingsContext';
import { MemoryRouter } from 'react-router-dom';

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <LanguageProvider>
      <SiteSettingsProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </SiteSettingsProvider>
    </LanguageProvider>
  );
}

describe('Customer routes & asset integrity', () => {
  it('verifies all 15 product image files exist in public/images/products', () => {
    const publicRoot = path.resolve(process.cwd(), 'public');
    for (const product of INITIAL_PRODUCTS) {
      const img = product.images[0];
      expect(fs.existsSync(path.join(publicRoot, img.mainWebp))).toBe(true);
      expect(fs.existsSync(path.join(publicRoot, img.cardWebp))).toBe(true);
      expect(fs.existsSync(path.join(publicRoot, img.thumbWebp))).toBe(true);
      expect(fs.existsSync(path.join(publicRoot, img.fallbackJpg))).toBe(true);
    }
  });

  it('renders About, Contact, Legal, and 404 pages in Arabic RTL by default', () => {
    renderWithProviders(<AboutPage />);
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');

    renderWithProviders(<ContactPage />);
    expect(screen.getAllByText(/WhatsApp Business/i).length).toBeGreaterThan(0);

    renderWithProviders(<LegalPage type="privacy" />);
    expect(screen.getByText(/سياسة الخصوصية/)).toBeInTheDocument();

    renderWithProviders(<NotFoundPage />);
    expect(screen.getByText('404')).toBeInTheDocument();
  });
});
