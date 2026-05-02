import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { FoodItem } from '@/types';
import { AUTH_CHANGE_EVENT, getLocalUser } from '@/lib/auth';

export interface CartItem extends FoodItem {
  quantity: number;
  addedAt: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: FoodItem) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalAmount: number;
  discountedTotalAmount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const CART_STORAGE_KEY_PREFIX = 'easymeals_cart_v1';
const CART_ITEM_TTL_MS = 60 * 60 * 1000;
const FACULTY_MEAL_DISCOUNT_PERCENTAGE = 5;
const FACULTY_UNIQUE_ITEMS_MINIMUM = 5;

const isItemExpired = (item: CartItem, now = Date.now()) => now - item.addedAt >= CART_ITEM_TTL_MS;

const sanitizeCart = (items: CartItem[]) => {
  const now = Date.now();
  return items.filter((item) => !isItemExpired(item, now));
};

const getCartStorageKey = () => {
  const currentUser = getLocalUser();
  return currentUser?.id ? `${CART_STORAGE_KEY_PREFIX}_${currentUser.id}` : `${CART_STORAGE_KEY_PREFIX}_guest`;
};

const parseStoredCart = (raw: string | null): CartItem[] => {
  if (!raw) return [];
  const parsed = JSON.parse(raw) as CartItem[];
  if (!Array.isArray(parsed)) return [];
  return sanitizeCart(parsed);
};

const loadInitialCart = (storageKey: string): CartItem[] => {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) return parseStoredCart(raw);
    return [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartStorageKey, setCartStorageKey] = useState<string>(() => getCartStorageKey());
  const [cart, setCart] = useState<CartItem[]>(() => loadInitialCart(getCartStorageKey()));

  const addToCart = (item: FoodItem) => {
    setCart((prev) => {
      const validItems = sanitizeCart(prev);
      const existing = validItems.find((cartItem) => cartItem.id === item.id);
      if (existing) {
        return validItems;
      }
      return [...validItems, { ...item, quantity: 1, addedAt: Date.now() }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => sanitizeCart(prev).filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(id);
      return;
    }
    setCart((prev) =>
      sanitizeCart(prev).map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  }, [cart, cartStorageKey]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleAuthChange = () => {
      const nextStorageKey = getCartStorageKey();
      setCartStorageKey(nextStorageKey);
      setCart(loadInitialCart(nextStorageKey));
    };

    window.addEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, handleAuthChange);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCart((prev) => sanitizeCart(prev));
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  const activeCart = useMemo(() => sanitizeCart(cart), [cart]);

  const totalItems = activeCart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalAmount = activeCart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const uniqueItemCount = activeCart.length;
  const currentUser = getLocalUser();
  const isFacultyMealDiscountEligible =
    currentUser?.role === 'faculty' && uniqueItemCount >= FACULTY_UNIQUE_ITEMS_MINIMUM;
  const discountedTotalAmount = isFacultyMealDiscountEligible
    ? Math.round(subtotalAmount * (1 - FACULTY_MEAL_DISCOUNT_PERCENTAGE / 100))
    : subtotalAmount;
  const totalAmount = subtotalAmount;

  return (
    <CartContext.Provider
      value={{
        cart: activeCart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalAmount,
        discountedTotalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
