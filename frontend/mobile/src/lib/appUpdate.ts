import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';
import { API_URL } from './api';

/**
 * "Is there a newer version in the store?" The website serves a tiny file, app-version.json (frontend/landing), with the newest
 * store version and the two store links. When a new build goes live in the stores, raise "latest" there (and fill in the store links);
 * the Settings page then offers the update. It is our own site, so nothing about the person is sent: it is a plain download.
 */
const SITE = (process.env.EXPO_PUBLIC_SHARE_URL || API_URL).replace(/\/+$/, '');

export const APP_VERSION: string = Constants.expoConfig?.version ?? '0.0.0';

export type StoreUpdate = { latest: string; url: string };

/** True when `a` is a higher version than `b` ("1.0.10" > "1.0.9"). */
export function isNewer(a: string, b: string): boolean {
  const x = a.split('.').map((n) => parseInt(n, 10) || 0);
  const y = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

/**
 * The newer store version, with the link for this phone, or null: up to date, no store link yet, offline, or anything unexpected
 * (it stays quiet rather than showing an error).
 */
export async function checkStoreUpdate(): Promise<StoreUpdate | null> {
  try {
    const res = await fetch(`${SITE}/app-version.json?t=${Date.now()}`, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const j = (await res.json()) as { latest?: unknown; androidUrl?: unknown; iosUrl?: unknown };
    const latest = typeof j.latest === 'string' ? j.latest : '';
    const url = Platform.OS === 'ios' ? j.iosUrl : j.androidUrl;
    if (!latest || typeof url !== 'string' || !/^https?:\/\//.test(url) || !isNewer(latest, APP_VERSION)) return null;
    return { latest, url };
  } catch {
    return null;
  }
}

export function openStore(url: string) {
  void Linking.openURL(url).catch(() => undefined);
}
