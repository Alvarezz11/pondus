import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import { applyAppearance } from './theme.js';
import { getLang, setLang } from './i18n.js';

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [user, setUserState] = useState(undefined); // undefined = cargando, null = sin sesión
  const [lang, setLangState] = useState(getLang);
  const setUser = useCallback((u) => {
    setUserState(u);
    if (u) { applyAppearance(u.theme, u.accent); setLangState(setLang(u.lang || 'auto')); }
  }, []);
  const [groups, setGroups] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [version, setVersion] = useState(0); // se incrementa cuando cambian datos
  const [toasts, setToasts] = useState([]);
  const tid = useRef(0);

  const toast = useCallback((text, kind = 'info', ms = 2600) => {
    const id = ++tid.current;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), ms);
  }, []);

  const loadData = useCallback(async () => {
    const [g, e] = await Promise.all([api.get('/groups'), api.get('/exercises')]);
    setGroups(g.groups);
    setExercises(e.exercises);
  }, []);

  const refresh = useCallback(async () => {
    try { await loadData(); } catch { /* el 401 se gestiona por evento */ }
    setVersion((v) => v + 1);
  }, [loadData]);

  useEffect(() => {
    api.get('/me').then(async (r) => { setUser(r.user); await loadData().catch(() => {}); })
      .catch(() => setUser(null));
    const onUnauth = () => setUser(null);
    window.addEventListener('pondus:unauthorized', onUnauth);
    return () => window.removeEventListener('pondus:unauthorized', onUnauth);
  }, [loadData, setUser]);

  const login = useCallback(async (u) => { setUser(u); await loadData(); setVersion((v) => v + 1); }, [loadData, setUser]);
  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    setUser(null); setGroups([]); setExercises([]);
    location.hash = '#/';
  }, [setUser]);

  const groupById = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const exerciseById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  const value = { lang, user, setUser, groups, exercises, groupById, exerciseById, refresh, version, toast, login, logout };
  return (
    <Ctx.Provider value={value}>
      <div key={lang} style={{ display: 'contents' }}>{children}</div>
      <div className="toasts">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.text}</div>)}
      </div>
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);

/** Carga datos de la API y recarga cuando cambia `version` o las dependencias. */
export function useApi(url, deps = []) {
  const { version } = useStore();
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    if (!url) return;
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    api.get(url).then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, version, ...deps]);
  return state;
}
