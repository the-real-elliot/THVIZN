import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CartItem, Product, SizeOption } from '../types/store';
import { useStore } from './StoreContext';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  discountCode: string | null;
  discountLabel: string | null;
  discountAmount: number;
  shippingFee: number;
  finalTotal: number;
  amountToFreeShipping: number;
  freeShippingThreshold: number;
  isDrawerOpen: boolean;
  lastAddedMessage: string | null;
  stockWarning: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, colorName: string, size: SizeOption, quantity?: number) => boolean;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  applyPromoCode: (code: string, customerEmail?: string) => { ok: boolean; message: string };
  removePromoCode: () => void;
  clearNotification: () => void;
  clearStockWarning: () => void;
}

const STORAGE_KEY_ITEMS = 'thvizn_cart_v1';
const STORAGE_KEY_PROMO = 'thvizn_promo_v1';

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { db, getVariantStock, validateCoupon } = useStore();

  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_ITEMS);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [discountCode, setDiscountCode] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROMO);
      return saved || null;
    } catch {
      return null;
    }
  });

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [lastAddedMessage, setLastAddedMessage] = useState<string | null>(null);
  const [stockWarning, setStockWarning] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (discountCode) {
        localStorage.setItem(STORAGE_KEY_PROMO, discountCode);
      } else {
        localStorage.removeItem(STORAGE_KEY_PROMO);
      }
    } catch {
      // ignore
    }
  }, [discountCode]);

  // Sync live product pricing updates made in Admin directly into active cart items
  useEffect(() => {
    setItems((prev) =>
      prev.map((item) => {
        const live = db.products.find((p) => p.id === item.productId);
        if (!live) return item;
        if (live.price === item.price && live.name === item.name) return item;
        return {
          ...item,
          price: live.price,
          originalPrice: live.originalPrice,
          name: live.name,
        };
      })
    );
  }, [db.products]);

  useEffect(() => {
    if (!lastAddedMessage) return;
    const timer = window.setTimeout(() => setLastAddedMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [lastAddedMessage]);

  useEffect(() => {
    if (!stockWarning) return;
    const timer = window.setTimeout(() => setStockWarning(null), 3500);
    return () => window.clearTimeout(timer);
  }, [stockWarning]);

  const addItem = (
    product: Product,
    colorName: string,
    size: SizeOption,
    quantity = 1
  ): boolean => {
    const color = product.colors.find((c) => c.name === colorName) ?? product.colors[0];
    const key = `${product.id}__${color.name}__${size}`;
    const available = getVariantStock(product.id, color.name, size);
    const existingQty = items.find((i) => i.key === key)?.quantity ?? 0;

    if (available <= 0) {
      setStockWarning(`${product.name} (${color.name} / ${size}) is currently out of stock.`);
      return false;
    }

    if (existingQty + quantity > available) {
      setStockWarning(
        `Only ${available} unit${available === 1 ? '' : 's'} left in stock for ${product.name} (${size}).`
      );
      return false;
    }

    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(available, item.quantity + quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          image: color.images[0],
          colorName: color.name,
          colorHex: color.hex,
          size,
          quantity: Math.min(available, Math.max(1, quantity)),
        },
      ];
    });

    setLastAddedMessage(`Added ${product.name} (${size}) to bag`);
    setIsDrawerOpen(true);
    return true;
  };

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    const item = items.find((i) => i.key === key);
    if (!item) return;
    const available = getVariantStock(item.productId, item.colorName, item.size);
    const capped = available > 0 ? Math.min(available, Math.max(1, quantity)) : quantity;
    if (quantity > available && available > 0) {
      setStockWarning(`Max available stock (${available}) reached for ${item.name} (${item.size}).`);
    }
    setItems((prev) =>
      prev.map((it) => (it.key === key ? { ...it, quantity: capped } : it))
    );
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => {
    setItems([]);
    setDiscountCode(null);
  };

  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  );

  const applyPromoCode = (rawCode: string, customerEmail?: string) => {
    const res = validateCoupon(rawCode, subtotal, items, customerEmail);
    if (!res.valid || !res.coupon) {
      return { ok: false, message: res.message };
    }
    setDiscountCode(res.coupon.code);
    return { ok: true, message: res.message };
  };

  const removePromoCode = () => setDiscountCode(null);

  const freeShippingThreshold = db.settings.freeShippingThreshold ?? 1999;
  const standardShippingFee = db.settings.standardShippingFee ?? 149;

  const totals = useMemo(() => {
    const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
    let discountAmount = 0;
    let discountLabel: string | null = null;
    let grantsFreeShipping = false;

    if (discountCode && subtotal > 0) {
      const check = validateCoupon(discountCode, subtotal, items);
      if (check.valid && check.coupon) {
        discountAmount = check.discountAmount;
        discountLabel = check.coupon.description;
        grantsFreeShipping = check.grantsFreeShipping;
      }
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const shippingFee =
      subtotal === 0
        ? 0
        : grantsFreeShipping || afterDiscount >= freeShippingThreshold
        ? 0
        : standardShippingFee;
    const finalTotal = afterDiscount + shippingFee;
    const amountToFreeShipping = grantsFreeShipping
      ? 0
      : Math.max(0, freeShippingThreshold - afterDiscount);

    return {
      totalCount,
      subtotal,
      discountLabel,
      discountAmount,
      shippingFee,
      finalTotal,
      amountToFreeShipping,
      freeShippingThreshold,
    };
  }, [items, discountCode, subtotal, validateCoupon, freeShippingThreshold, standardShippingFee]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...totals,
        discountCode,
        isDrawerOpen,
        lastAddedMessage,
        stockWarning,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyPromoCode,
        removePromoCode,
        clearNotification: () => setLastAddedMessage(null),
        clearStockWarning: () => setStockWarning(null),
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
