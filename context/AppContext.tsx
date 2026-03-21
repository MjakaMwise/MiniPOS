import { Language } from '@/constants/i18n';
import React, { createContext, useContext, useState } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface AppContextType {
  // Auth
  isAuthenticated: boolean;
  isFirstLogin: boolean;
  setIsAuthenticated: (value: boolean) => void;
  setIsFirstLogin: (value: boolean) => void;

  // Language
  language: Language;
  setLanguage: (lang: Language) => void;

  // Cart
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  updateCartQuantity: (id: string, quantity: number) => void;

  // Shop
  shopName: string;
  setShopName: (name: string) => void;

  // Theme
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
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
  children: React.ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isFirstLogin, setIsFirstLogin] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [shopName, setShopName] = useState('Demo Shop');
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');

  const addToCart = (newItem: CartItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === newItem.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === newItem.id
            ? { ...item, quantity: item.quantity + newItem.quantity }
            : item
        );
      }
      return [...prevCart, newItem];
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
  };

  const updateCartQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
    } else {
      setCart((prevCart) =>
        prevCart.map((item) =>
          item.id === id ? { ...item, quantity } : item
        )
      );
    }
  };

  const value: AppContextType = {
    isAuthenticated,
    isFirstLogin,
    setIsAuthenticated,
    setIsFirstLogin,
    language,
    setLanguage,
    cart,
    addToCart,
    removeFromCart,
    clearCart,
    updateCartQuantity,
    shopName,
    setShopName,
    themeMode,
    setThemeMode,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
