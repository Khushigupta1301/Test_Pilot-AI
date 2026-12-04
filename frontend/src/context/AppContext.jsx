import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getHealth } from '../api';

const AppContext = createContext(null);

export const THEMES = [
  { id: 'midnight', label: 'Midnight', description: 'Dark navy with purple & blue accents (default)', swatch: ['#080c1c', '#8b5cf6', '#3b82f6'] },
  { id: 'aurora', label: 'Aurora', description: 'Deep teal-navy with cyan & violet glow', swatch: ['#061620', '#22d3ee', '#a78bfa'] },
  { id: 'daylight', label: 'Daylight', description: 'Light mode for bright rooms & projectors', swatch: ['#f3f5ff', '#6d4aff', '#2f6bff'] },
];

export const PREF_DEFAULTS = {
  autoOpenResults: true,
  pageSize: 10,
  reduceMotion: false,
  healthInterval: 30,
};

function readJson(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable — settings just won't persist */
  }
}

export function AppProvider({ children }) {
  const [theme, setThemeState] = useState(() => readJson('tp.theme', 'midnight'));
  const [prefs, setPrefs] = useState(() => ({ ...PREF_DEFAULTS, ...readJson('tp.prefs', {}) }));
  const [selectedId, setSelectedIdState] = useState(() => readJson('tp.selectedId', null));
  const [lastCompare, setLastCompare] = useState(null); // raw compare response when it had no id
  const [health, setHealth] = useState({ status: 'checking', data: null, error: null, latencyMs: null, checkedAt: null });
  const checking = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeJson('tp.theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.motion = prefs.reduceMotion ? 'reduced' : 'full';
    writeJson('tp.prefs', prefs);
  }, [prefs]);

  const setTheme = useCallback((t) => setThemeState(t), []);
  const updatePref = useCallback((key, value) => setPrefs((p) => ({ ...p, [key]: value })), []);
  const resetPrefs = useCallback(() => setPrefs(PREF_DEFAULTS), []);

  const setSelectedId = useCallback((id) => {
    setSelectedIdState(id);
    writeJson('tp.selectedId', id);
  }, []);

  const checkHealth = useCallback(async () => {
    if (checking.current) return;
    checking.current = true;
    setHealth((h) => ({ ...h, status: h.status === 'online' ? 'online' : 'checking' }));
    try {
      const { data, latencyMs } = await getHealth();
      setHealth({ status: 'online', data, error: null, latencyMs, checkedAt: new Date() });
    } catch (error) {
      setHealth({ status: 'offline', data: null, error, latencyMs: null, checkedAt: new Date() });
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    checkHealth();
    if (!prefs.healthInterval) return undefined;
    const t = setInterval(checkHealth, prefs.healthInterval * 1000);
    return () => clearInterval(t);
  }, [checkHealth, prefs.healthInterval]);

  const value = useMemo(
    () => ({
      theme, setTheme, prefs, updatePref, resetPrefs,
      selectedId, setSelectedId,
      lastCompare, setLastCompare,
      health, checkHealth,
    }),
    [theme, setTheme, prefs, updatePref, resetPrefs, selectedId, setSelectedId, lastCompare, health, checkHealth],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
