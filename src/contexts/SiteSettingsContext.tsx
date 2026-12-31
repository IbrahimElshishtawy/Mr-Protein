import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_SITE_SETTINGS } from '@/data/catalogDraft';
import { fetchSiteSettings } from '@/services/catalogService';
import type { SiteSettings } from '@/types';

interface SiteSettingsContextValue {
  settings: SiteSettings;
  refreshSettings: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | null>(null);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const refreshSettings = async () => {
    const loaded = await fetchSiteSettings();
    setSettings(loaded);
  };

  useEffect(() => {
    void refreshSettings();
  }, []);

  return (
    <SiteSettingsContext.Provider value={{ settings, refreshSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  const ctx = useContext(SiteSettingsContext);
  if (!ctx) throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  return ctx;
}
