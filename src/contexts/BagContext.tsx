import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { BagItem, Product } from '@/types';

interface BagContextValue {
  items: BagItem[];
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearBag: () => void;
  totalCount: number;
  subtotal: number | null;
  hasUnpricedItems: boolean;
}

const BagContext = createContext<BagContextValue | null>(null);
const BAG_STORAGE_KEY = 'mr_protein_bag_v1';

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<BagItem[]>(() => {
    try {
      const raw = localStorage.getItem(BAG_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as BagItem[]) : [];
    } catch {
      return [];
    }
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product: Product, quantity = 1) => {
    if (product.availability === 'out_of_stock') return;
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: Math.min(20, i.quantity + quantity) }
            : i
        );
      }
      const primaryImg = product.images[0]?.thumbWebp || product.images[0]?.cardWebp || '';
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          sku: product.sku,
          name: product.name,
          packagingBrand: product.packagingBrand,
          sizeText: product.sizeText,
          image: primaryImg,
          unitPrice: product.price,
          currency: product.currency,
          quantity: Math.max(1, Math.min(20, quantity)),
          availability: product.availability,
        },
      ];
    });
    setIsDrawerOpen(true);
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(20, quantity) } : i
      )
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearBag = () => setItems([]);

  const { totalCount, subtotal, hasUnpricedItems } = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const unpriced = items.some((item) => item.unitPrice === null);
    const sub = unpriced
      ? null
      : items.reduce((sum, item) => sum + (item.unitPrice ?? 0) * item.quantity, 0);
    return { totalCount: count, subtotal: sub, hasUnpricedItems: unpriced };
  }, [items]);

  return (
    <BagContext.Provider
      value={{
        items,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearBag,
        totalCount,
        subtotal,
        hasUnpricedItems,
      }}
    >
      {children}
    </BagContext.Provider>
  );
}

export function useBag() {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error('useBag must be used within BagProvider');
  return ctx;
}
