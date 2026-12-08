import { useEffect, useState, useRef } from 'react';
import { errMsg, isCancel } from '../services/api';

export function useDebounce(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** fn(signal) => Promise<response>. Aborts outdated requests automatically. */
export function useFetch(fn, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    fnRef.current(ctrl.signal)
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((e) => { if (!isCancel(e)) setState({ data: null, loading: false, error: errMsg(e) }); });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export function useTitle(title) {
  useEffect(() => { document.title = title ? `${title} · GradeUp` : 'GradeUp'; }, [title]);
}
