// What every page shares: the catalogue from the server, the cart, the cart drawer and the toast.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { priceLine, orderTotals } from '@shared/pricing.js';
import { api, store } from './lib.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const MERGE = ['poster', 'split', 'pack', 'addon'];
const keyOf = (line) => {
  if (!MERGE.includes(line.kind)) return `${line.kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const { qty, ...rest } = line;
  return JSON.stringify(rest);
};

export function StoreProvider({ children }) {
  const [catalog, setCatalog] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [items, setItems] = useState(() => store.get('cart', []));
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState({ text: '', n: 0 });

  const load = useCallback(() => {
    setLoadError('');
    api('/catalog').then(setCatalog, (e) => setLoadError(e.message));
  }, []);
  useEffect(load, [load]);

  useEffect(() => {
    store.set('cart', items);
  }, [items]);
  // another tab changed the cart
  useEffect(() => {
    const on = (e) => e.key === 'zorva.cart' && setItems(store.get('cart', []));
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, []);

  const timer = useRef();
  const toast = useCallback((text) => {
    setToastMsg((t) => ({ text, n: t.n + 1 }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg((t) => ({ ...t, text: '' })), 2800);
  }, []);

  const byId = useMemo(() => new Map((catalog?.products || []).map((p) => [p.id, p])), [catalog]);
  const find = useCallback((id) => byId.get(id), [byId]);

  const cart = useMemo(() => {
    const add = (line, { open = true } = {}) => {
      const key = keyOf(line);
      setItems((xs) => {
        const same = xs.find((x) => x.key === key);
        if (same) return xs.map((x) => (x === same ? { ...x, line: { ...x.line, qty: Math.min(20, x.line.qty + line.qty) } } : x));
        return [...xs, { key, line }];
      });
      if (open) setCartOpen(true);
    };
    const setQty = (key, qty) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, line: { ...x.line, qty: Math.max(1, Math.min(20, qty)) } } : x)));
    const remove = (key) => setItems((xs) => xs.filter((x) => x.key !== key));
    const clear = () => setItems([]);
    // each item priced with today's prices; one that can no longer be sold says why
    const priced = catalog
      ? items.map((x) => {
          try {
            return { ...x, ...priceLine(x.line, catalog.prices, find) };
          } catch (e) {
            return { ...x, error: e.message, title: 'No longer available', desc: e.message, unit: 0, mrp: 0 };
          }
        })
      : [];
    const count = items.reduce((t, x) => t + x.line.qty, 0);
    const totals = (pay) => orderTotals(priced.filter((x) => !x.error), pay, catalog.prices);
    return { items, priced, count, add, setQty, remove, clear, totals };
  }, [items, catalog, find]);

  const value = { catalog, loadError, reload: load, find, cart, cartOpen, setCartOpen, toast, toastMsg };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
