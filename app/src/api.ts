import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const PORT = 8787;

/** The server runs on the computer that serves the app, so its address can be worked out. */
export function defaultServer(): string {
  if (Platform.OS === 'web') return `http://${globalThis.location?.hostname ?? 'localhost'}:${PORT}`;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:${PORT}`;
}

export type Connection = { server: string; code: string };

const secret = {
  get: (key: string) => (Platform.OS === 'web' ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key)),
  set: (key: string, value: string) =>
    Platform.OS === 'web' ? AsyncStorage.setItem(key, value) : SecureStore.setItemAsync(key, value),
};

export async function loadConnection(): Promise<Connection> {
  return {
    server: (await AsyncStorage.getItem('server')) || defaultServer(),
    code: (await secret.get('familyCode')) ?? '',
  };
}

export async function saveConnection({ server, code }: Connection) {
  // An unchanged default is not stored, so a new network address is picked up.
  if (server === defaultServer()) await AsyncStorage.removeItem('server');
  else await AsyncStorage.setItem('server', server);
  await secret.set('familyCode', code);
}

export class ApiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

type Options = { method?: string; json?: unknown; body?: BodyInit; type?: string; token?: string | null; timeoutMs?: number };

export async function request<T>(connection: Connection, path: string, options: Options = {}): Promise<T> {
  const { method = 'GET', json, body, type, token, timeoutMs = 15_000 } = options;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(connection.server + path, {
      method,
      signal: abort.signal,
      headers: {
        'X-Family-Code': connection.code,
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : type ? { 'Content-Type': type } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: json !== undefined ? JSON.stringify(json) : body,
    });
  } catch {
    throw new ApiError('offline', 'Cannot reach the server.');
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error?.code ?? 'server_error', data?.error?.message ?? 'Something went wrong.');
  return data as T;
}

export const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
