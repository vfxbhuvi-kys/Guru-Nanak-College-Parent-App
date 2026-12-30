/** Turning this device's notifications on and off. */
import { api } from '../services/api';
import type { Lang } from '../types';

/** `needs-install`: an iPhone only allows notifications from the Home Screen app. */
export type PushState = 'unsupported' | 'needs-install' | 'blocked' | 'off' | 'on';

/** Set when the user turns notifications off, so sign-in does not turn them back on. */
const OFF_KEY = 'gnc_push_off';

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent);

/** The service worker is registered only in the built app (see utils/pwa.ts). */
async function subscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

const decodeKey = (key: string) =>
  Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function subscribe(lang: Lang) {
  const { key } = await api.pushKey();
  if (!key) throw new Error('Notifications are not set up on the server.');
  const registration = await navigator.serviceWorker.ready;
  const current =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(key) }));
  await api.pushSubscribe(current.toJSON(), lang);
}

export async function pushState(): Promise<PushState> {
  if (!supported()) return isIos() ? 'needs-install' : 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && (await subscription()) ? 'on' : 'off';
}

/** Call straight from a tap: browsers only ask for permission then. */
export async function enablePush(lang: Lang) {
  if ((await Notification.requestPermission()) !== 'granted') return;
  localStorage.removeItem(OFF_KEY);
  await subscribe(lang);
}

export async function disablePush() {
  localStorage.setItem(OFF_KEY, '1');
  const current = await subscription();
  if (!current) return;
  await current.unsubscribe();
  await api.pushUnsubscribe(current.endpoint);
}

/** After sign-in or a language change: tell the server about this device again. */
export async function syncPush(lang: Lang) {
  if (!supported() || Notification.permission !== 'granted' || localStorage.getItem(OFF_KEY)) return;
  await subscribe(lang);
}

/** On sign-out, so the next person on a shared phone gets nothing meant for this one. */
export async function forgetPush() {
  if (supported()) await (await subscription())?.unsubscribe();
}
