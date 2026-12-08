import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/** Load data on mount and whenever the screen regains focus. Keeps the last good data while reloading. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = [], { refocus = true } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn); fnRef.current = fn;
  const first = useRef(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try { const d = await fnRef.current(); setData(d); setError(null); return d; }
    catch (e) { setError(e); return null; }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { reload(); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useFocusEffect(useCallback(() => {
    if (first.current) { first.current = false; return; }
    if (refocus) reload();
  }, [reload, refocus]));

  return { data, setData, error, loading, reload };
}

/** A clock that ticks every second, for countdowns. */
export function useNow(active = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}
