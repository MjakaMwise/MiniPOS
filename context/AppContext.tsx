import React, { createContext, useContext, useState } from 'react';

import type { ShopDatabase } from '@/database/client';
import { saveSettings, type Settings } from '@/database/settings';
import type { CartItem } from '@/lib/cart';

interface AppContextType {
  /** The records on this device. Screens use the hooks (useInventory, useCart, ...). */
  shop: ShopDatabase;
  /** Kept in the records, so they are still there after a restart */
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => Promise<void>;
  /** The sale that is being typed in. It is gone when the app closes. */
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
}

interface AppProviderProps {
  shop: ShopDatabase;
  storedSettings: Settings;
  children: React.ReactNode;
}

export function AppProvider({ shop, storedSettings, children }: AppProviderProps) {
  const [settings, setSettings] = useState(storedSettings);
  const [cart, setCart] = useState<CartItem[]>([]);

  const updateSettings = async (changes: Partial<Settings>) => {
    await shop.write((db) => saveSettings(db, changes));
    setSettings((current) => ({ ...current, ...changes }));
  };

  return (
    <AppContext.Provider value={{ shop, settings, updateSettings, cart, setCart }}>
      {children}
    </AppContext.Provider>
  );
}
