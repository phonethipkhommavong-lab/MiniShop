import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Product } from '../types/shop';

interface WishlistContextValue {
  wishlistIds: string[];
  wishlistCount: number;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue>({
  wishlistIds: [],
  wishlistCount: 0,
  isWishlisted: () => false,
  toggleWishlist: () => {},
  removeFromWishlist: () => {},
});

interface WishlistProviderProps {
  customerKey?: string;
  onNotify?: (message: string) => void;
  children: React.ReactNode;
}

export const WishlistProvider: React.FC<WishlistProviderProps> = ({
  customerKey,
  onNotify,
  children,
}) => {
  const storageKey = useMemo(
    () => `minishop_wishlist_v1:${(customerKey || 'guest').trim().toLowerCase()}`,
    [customerKey]
  );

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(
        `minishop_wishlist_v1:${(customerKey || 'guest').trim().toLowerCase()}`
      );
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        setWishlistIds([]);
        return;
      }
      const parsed = JSON.parse(raw);
      setWishlistIds(
        Array.isArray(parsed)
          ? parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          : []
      );
    } catch {
      setWishlistIds([]);
    }
  }, [storageKey]);

  const persistIds = useCallback(
    (next: string[]) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    },
    [storageKey]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    (product: Product) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(product.id);
        const next = exists
          ? prev.filter((id) => id !== product.id)
          : [product.id, ...prev];
        persistIds(next);
        onNotify?.(
          exists
            ? `ລຶບ "${product.name}" ອອກຈາກລາຍການທີ່ມັກແລ້ວ`
            : `ບັນທຶກ "${product.name}" ເປັນລາຍການທີ່ມັກແລ້ວ`
        );
        return next;
      });
    },
    [onNotify, persistIds]
  );

  const removeFromWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const next = prev.filter((id) => id !== productId);
        persistIds(next);
        return next;
      });
    },
    [persistIds]
  );

  const value = useMemo(
    () => ({
      wishlistIds,
      wishlistCount: wishlistIds.length,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
    }),
    [wishlistIds, isWishlisted, toggleWishlist, removeFromWishlist]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export function useWishlist(): WishlistContextValue {
  return useContext(WishlistContext);
}
