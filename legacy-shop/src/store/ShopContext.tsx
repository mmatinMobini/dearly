import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getColorway, getProduct } from '../data/products';
import {
  EMPTY_SHOP_STATE,
  bagCount,
  sanitizeShopState,
  shopReducer,
  subtotalOf,
} from '../lib/commerce';
import type { ColorwayId, GarmentId, ShopState, Size } from '../lib/types';

const STORAGE_KEY = 'morph.shop.v1';

function loadInitialState(): ShopState {
  if (typeof window === 'undefined') return EMPTY_SHOP_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_SHOP_STATE;
    return sanitizeShopState(JSON.parse(raw));
  } catch {
    return EMPTY_SHOP_STATE;
  }
}

export type CartTab = 'bag' | 'saved';

export interface ProductModalState {
  readonly productId: GarmentId;
  readonly colorId: ColorwayId;
}

export interface ToastItem {
  readonly id: string;
  readonly message: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

interface ShopContextValue {
  state: ShopState;
  bagCount: number;
  savedCount: number;
  subtotal: number;
  cartOpen: boolean;
  cartTab: CartTab;
  productModal: ProductModalState | null;
  searchOpen: boolean;
  menuOpen: boolean;
  checkoutOpen: boolean;
  toasts: readonly ToastItem[];
  addToBag: (productId: GarmentId, colorId: ColorwayId, size: Size, qty?: number) => void;
  addLookToBag: () => void;
  removeLine: (key: string) => void;
  setLineQty: (key: string, qty: number) => void;
  setLineSize: (key: string, size: Size) => void;
  clearBag: () => void;
  toggleSaved: (productId: GarmentId, colorId: ColorwayId) => void;
  removeSaved: (productId: GarmentId) => void;
  isSaved: (productId: GarmentId) => boolean;
  openCart: (tab?: CartTab) => void;
  closeCart: () => void;
  setCartTab: (tab: CartTab) => void;
  openProduct: (productId: GarmentId, colorId?: ColorwayId) => void;
  closeProduct: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  openMenu: () => void;
  closeMenu: () => void;
  openCheckout: () => void;
  closeCheckout: () => void;
  dismissToast: (id: string) => void;
  notify: (message: string, action?: { label: string; onClick: () => void }) => void;
}

const ShopContext = createContext<ShopContextValue | null>(null);

function makeId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(shopReducer, undefined, loadInitialState);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartTab, setCartTabState] = useState<CartTab>('bag');
  const [productModal, setProductModal] = useState<ProductModalState | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<string, number>());

  // Persist bag and saved items.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be blocked in private mode; the shop remains fully usable in memory.
    }
  }, [state]);

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => window.clearTimeout(timer));
      map.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((items) => items.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const notify = useCallback(
    (message: string, action?: { label: string; onClick: () => void }) => {
      const id = makeId();
      const toast: ToastItem = {
        id,
        message,
        actionLabel: action?.label,
        onAction: action?.onClick,
      };
      setToasts((items) => [...items.slice(-2), toast]);
      const timer = window.setTimeout(() => {
        setToasts((items) => items.filter((item) => item.id !== id));
        timers.current.delete(id);
      }, action ? 5200 : 3600);
      timers.current.set(id, timer);
    },
    [],
  );

  const openCart = useCallback((tab: CartTab = 'bag') => {
    setProductModal(null);
    setSearchOpen(false);
    setMenuOpen(false);
    setCheckoutOpen(false);
    setCartTabState(tab);
    setCartOpen(true);
  }, []);

  const closeCart = useCallback(() => setCartOpen(false), []);

  const setCartTab = useCallback((tab: CartTab) => setCartTabState(tab), []);

  const openProduct = useCallback((productId: GarmentId, colorId?: ColorwayId) => {
    const product = getProduct(productId);
    const color = colorId && product.colorways.some((item) => item.id === colorId)
      ? colorId
      : product.colorways[0].id;
    setCartOpen(false);
    setSearchOpen(false);
    setMenuOpen(false);
    setCheckoutOpen(false);
    setProductModal({ productId, colorId: color });
  }, []);

  const closeProduct = useCallback(() => setProductModal(null), []);
  const openSearch = useCallback(() => {
    setProductModal(null);
    setCartOpen(false);
    setMenuOpen(false);
    setSearchOpen(true);
  }, []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openMenu = useCallback(() => {
    setCartOpen(false);
    setSearchOpen(false);
    setMenuOpen(true);
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openCheckout = useCallback(() => {
    setCartOpen(false);
    setProductModal(null);
    setCheckoutOpen(true);
  }, []);
  const closeCheckout = useCallback(() => setCheckoutOpen(false), []);

  const addToBag = useCallback(
    (productId: GarmentId, colorId: ColorwayId, size: Size, qty = 1) => {
      const product = getProduct(productId);
      const color = getColorway(product, colorId);
      dispatch({ type: 'bag/add', productId, colorId: color.id, size, qty });
      notify(`${product.name} · ${color.name} / ${size} added to bag`, {
        label: 'View bag',
        onClick: () => openCart('bag'),
      });
    },
    [notify, openCart],
  );

  const addLookToBag = useCallback(() => {
    dispatch({ type: 'bag/addLook' });
    notify('After Hours look added to your bag');
    openCart('bag');
  }, [notify, openCart]);

  const removeLine = useCallback((key: string) => dispatch({ type: 'bag/remove', key }), []);
  const setLineQty = useCallback((key: string, qty: number) => dispatch({ type: 'bag/setQty', key, qty }), []);
  const setLineSize = useCallback((key: string, size: Size) => dispatch({ type: 'bag/setSize', key, size }), []);
  const clearBag = useCallback(() => dispatch({ type: 'bag/clear' }), []);

  const toggleSaved = useCallback(
    (productId: GarmentId, colorId: ColorwayId) => {
      const product = getProduct(productId);
      const alreadySaved = state.saved.some((item) => item.productId === productId);
      dispatch({ type: 'saved/toggle', productId, colorId });
      if (alreadySaved) {
        notify(`${product.name} removed from saved`);
      } else {
        notify(`${product.name} saved for later`, { label: 'View saved', onClick: () => openCart('saved') });
      }
    },
    [notify, openCart, state.saved],
  );

  const removeSaved = useCallback((productId: GarmentId) => dispatch({ type: 'saved/remove', productId }), []);
  const isSaved = useCallback(
    (productId: GarmentId) => state.saved.some((item) => item.productId === productId),
    [state.saved],
  );

  const value = useMemo<ShopContextValue>(
    () => ({
      state,
      bagCount: bagCount(state.bag),
      savedCount: state.saved.length,
      subtotal: subtotalOf(state.bag),
      cartOpen,
      cartTab,
      productModal,
      searchOpen,
      menuOpen,
      checkoutOpen,
      toasts,
      addToBag,
      addLookToBag,
      removeLine,
      setLineQty,
      setLineSize,
      clearBag,
      toggleSaved,
      removeSaved,
      isSaved,
      openCart,
      closeCart,
      setCartTab,
      openProduct,
      closeProduct,
      openSearch,
      closeSearch,
      openMenu,
      closeMenu,
      openCheckout,
      closeCheckout,
      dismissToast,
      notify,
    }),
    [
      state,
      cartOpen,
      cartTab,
      productModal,
      searchOpen,
      menuOpen,
      checkoutOpen,
      toasts,
      addToBag,
      addLookToBag,
      removeLine,
      setLineQty,
      setLineSize,
      clearBag,
      toggleSaved,
      removeSaved,
      isSaved,
      openCart,
      closeCart,
      setCartTab,
      openProduct,
      closeProduct,
      openSearch,
      closeSearch,
      openMenu,
      closeMenu,
      openCheckout,
      closeCheckout,
      dismissToast,
      notify,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used inside <ShopProvider>.');
  return context;
}
