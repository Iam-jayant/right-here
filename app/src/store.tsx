import AsyncStorage from '@react-native-async-storage/async-storage';
import { findEmergency, type AskResult, type Guide } from '@right-here/shared';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError, loadConnection, request, saveConnection, type Connection } from './api';

export type Asked = { question: string; result: AskResult };

type Value = {
  ready: boolean;
  connection: Connection;
  guide: Guide | null;
  offline: boolean;
  problem: string;
  token: string | null;
  asked: Asked | null;
  connect: (c: Connection) => Promise<boolean>;
  refresh: () => Promise<void>;
  ask: (question: string) => Promise<AskResult>;
  /** Makes a request that needs the PIN, then reloads the guide. */
  change: <T = unknown>(path: string, method: string, json?: unknown) => Promise<T>;
  unlock: (pin: string) => Promise<void>;
  lock: () => void;
  /** Instructions opened on this phone since the last report. */
  opened: () => string[];
  noteOpened: (title: string) => void;
  clearOpened: () => void;
};

const Context = createContext<Value | null>(null);
export const useStore = () => useContext(Context)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [connection, setConnection] = useState<Connection>({ server: '', code: '' });
  const [guide, setGuide] = useState<Guide | null>(null);
  const [offline, setOffline] = useState(false);
  const [problem, setProblem] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [asked, setAsked] = useState<Asked | null>(null);

  const seen = useRef(new Set<string>());
  const noteOpened = useCallback((title: string) => void seen.current.add(title), []);

  const load = useCallback(async (c: Connection) => {
    if (!c.code) return false;
    try {
      const fresh = await request<Guide>(c, '/guide', { timeoutMs: 4000 });
      setGuide(fresh);
      setOffline(false);
      setProblem('');
      await AsyncStorage.setItem('guide', JSON.stringify(fresh));
      return true;
    } catch (error) {
      setOffline(error instanceof ApiError && error.code === 'offline');
      setProblem((error as Error).message);
      return false;
    }
  }, []);

  useEffect(() => {
    (async () => {
      // The saved copy is shown first, so emergency steps never wait for the network.
      const saved = await AsyncStorage.getItem('guide');
      if (saved) setGuide(JSON.parse(saved));
      const c = await loadConnection();
      setConnection(c);
      setReady(true);
      await load(c);
    })();
  }, [load]);

  const value: Value = {
    ready, connection, guide, offline, problem, token, asked,
    async connect(c) {
      setConnection(c);
      await saveConnection(c);
      return load(c);
    },
    async refresh() {
      await load(connection);
    },
    async ask(question) {
      let result: AskResult;
      // Checked on the phone first: no waiting and no network needed.
      const emergency = findEmergency(question, guide?.protocols ?? []);
      if (emergency) {
        result = { status: 'emergency', matches: [], conflict: false, protocolId: emergency.protocolId };
        request(connection, '/ask', { method: 'POST', json: { question } }).catch(() => {});
      } else {
        try {
          result = await request<AskResult>(connection, '/ask', { method: 'POST', json: { question }, timeoutMs: 25_000 });
          setOffline(false);
        } catch (error) {
          if (error instanceof ApiError && error.code === 'offline') setOffline(true);
          result = { status: 'unavailable', matches: [], conflict: false, protocolId: null };
        }
      }
      setAsked({ question, result });
      return result;
    },
    async change<T>(path: string, method: string, json?: unknown) {
      try {
        const data = await request<T>(connection, path, { method, json, token });
        await load(connection);
        return data;
      } catch (error) {
        if (error instanceof ApiError && error.code === 'locked') setToken(null);
        throw error;
      }
    },
    async unlock(pin) {
      const session = await request<{ token: string }>(connection, '/session', { method: 'POST', json: { pin } });
      setToken(session.token);
    },
    lock: () => setToken(null),
    noteOpened,
    opened: () => [...seen.current].slice(-20),
    clearOpened: () => seen.current.clear(),
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
