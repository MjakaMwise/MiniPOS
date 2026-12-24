import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { ShopDatabase, SqlDatabase } from '@/database/client';
import { loadSettings, saveSettings, type Settings } from '@/database/settings';
import { hasOwner, requireOwner, type Staff } from '@/database/staff';
import { ShopError } from '@/lib/errors';
import type { CartItem } from '@/lib/cart';

/** Away from the app for longer than this, and it asks for the PIN again. */
const LOCK_AFTER_MS = 5 * 60_000;

interface AppContextType {
  /** The records on this device. Screens use the hooks (useInventory, useCart, ...). */
  shop: ShopDatabase;
  /** Kept in the records, so they are still there after a restart */
  settings: Settings;
  updateSettings: (changes: Partial<Settings>) => Promise<void>;
  /** Reads the settings again and empties the cart, after a backup is loaded */
  recordsReplaced: () => Promise<void>;
  /** False until the shop has an owner with a PIN */
  ownerExists: boolean;
  /** Who typed a PIN. Not kept: after a restart somebody has to sign in again. */
  user: Staff | null;
  isOwner: boolean;
  signedIn: (user: Staff) => Promise<void>;
  lock: () => void;
  /** For changes a cashier may not make. Refused by the records, whatever the screen shows. */
  ownerWrite: <T>(work: (db: SqlDatabase) => Promise<T>) => Promise<T>;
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
  storedOwner: boolean;
  children: React.ReactNode;
}

export function AppProvider({ shop, storedSettings, storedOwner, children }: AppProviderProps) {
  const [settings, setSettings] = useState(storedSettings);
  const [ownerExists, setOwnerExists] = useState(storedOwner);
  const [user, setUser] = useState<Staff | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const awaySince = useRef<number | null>(null);

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'background') awaySince.current = Date.now();
      if (state !== 'active') return;
      if (awaySince.current !== null && Date.now() - awaySince.current > LOCK_AFTER_MS) setUser(null);
      awaySince.current = null;
    });
    return () => appState.remove();
  }, []);

  const ownerWrite = <T,>(work: (db: SqlDatabase) => Promise<T>) =>
    shop.write(async (db) => {
      if (!user) throw new ShopError('errOwnerOnly');
      await requireOwner(db, user.id);
      return work(db);
    });

  const updateSettings = async (changes: Partial<Settings>) => {
    // Before there is an owner, the first start may choose a language
    if (ownerExists) await ownerWrite((db) => saveSettings(db, changes));
    else await shop.write((db) => saveSettings(db, changes));
    setSettings((current) => ({ ...current, ...changes }));
  };

  const recordsReplaced = async () => {
    setCart([]);
    setSettings(await shop.read(loadSettings));
  };

  const signedIn = async (person: Staff) => {
    setSettings(await shop.read(loadSettings));
    setOwnerExists(await shop.read(hasOwner));
    setUser(person);
  };

  return (
    <AppContext.Provider
      value={{
        shop,
        settings,
        updateSettings,
        recordsReplaced,
        ownerExists,
        user,
        isOwner: user?.role === 'owner',
        signedIn,
        lock: () => setUser(null),
        ownerWrite,
        cart,
        setCart,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
