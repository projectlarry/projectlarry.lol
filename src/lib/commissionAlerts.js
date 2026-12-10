import { supabase } from '@/lib/supabase';

// Browser push for "commission slots are open again". The subscription list lives in Supabase and is
// only touched by the commission-notifications edge function (see supabase/functions).
const VAPID_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

// Set up = the Supabase connection and the VAPID public key are both in the build.
export const alertsConfigured = !!(supabase && VAPID_KEY);

export const alertsAvailable = () =>
  alertsConfigured &&
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

const keyBytes = (value) => {
  const b64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const registration = () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);

const call = async (body) => {
  const { data, error } = await supabase.functions.invoke('commission-notifications', { body });
  if (error) {
    let message = error.message || 'The notification request failed.';
    try {
      const response = error.context;
      const payload = response && typeof response.clone === 'function'
        ? await response.clone().json()
        : null;
      if (payload?.error) message = payload.error;
    } catch {
      // Keep the original Supabase error when the response has no JSON body.
    }
    throw new Error(message);
  }
  return data;
};

// The server's public key. Subscriptions must use the key that matches the server's private key, or
// push services reject every notification. Falls back to the build key for an older function deploy.
let serverKey;
const publicKey = async () => {
  if (serverKey) return serverKey;
  try {
    serverKey = (await call({ action: 'config' }))?.publicKey || VAPID_KEY;
  } catch (error) {
    if (!/unknown action/i.test(error.message)) throw error;
    serverKey = VAPID_KEY;
  }
  return serverKey;
};

const keyOf = (sub) => {
  const raw = sub?.options?.applicationServerKey;
  if (!raw) return null;
  return btoa(String.fromCharCode(...new Uint8Array(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

// A subscription made with the right key, replacing one made with an old or different key.
const currentSubscription = async (reg, create) => {
  const key = (await publicKey()).replace(/=+$/, '');
  let sub = await reg.pushManager.getSubscription();
  if (sub && keyOf(sub) && keyOf(sub) !== key) {
    await sub.unsubscribe().catch(() => {});
    sub = null;
    create = true;
  }
  if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) });
  return sub;
};

// Already subscribed in this browser? Doesn't register anything or ask for permission.
export async function hasAlert() {
  if (!alertsAvailable() || Notification.permission !== 'granted') return false;
  const reg = await navigator.serviceWorker.getRegistration();
  return !!(await reg?.pushManager.getSubscription());
}

// Returns 'on', or 'blocked' when the browser won't allow notifications.
export async function turnOnAlert() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return 'blocked';
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub = await currentSubscription(reg, true);
  try {
    await call({ action: 'subscribe', subscription: sub.toJSON() });
  } catch (error) {
    // The server never saved it, so undo the browser side too. Otherwise the bell would show
    // "on" after a reload while no notification could ever arrive.
    await sub.unsubscribe().catch(() => {});
    throw error;
  }
  return 'on';
}

// On page load for a browser that already has the bell on: fix a subscription made with the wrong key
// and save it again, in case the server dropped it. Quiet: nothing to show if it fails.
export async function syncAlert() {
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg || !(await reg.pushManager.getSubscription())) return;
  const sub = await currentSubscription(reg, false);
  if (sub) await call({ action: 'subscribe', subscription: sub.toJSON() });
}

export async function turnOffAlert() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;

  // Unsubscribe in the browser first. This is the actual opt-out action and
  // must not be blocked by a failed cleanup request to our database.
  const removed = await sub.unsubscribe();
  if (!removed) throw new Error('Your browser could not turn off this notification subscription.');

  // The browser push service invalidates the endpoint. If database cleanup
  // fails, the next notification attempt will prune the expired endpoint.
  try {
    await call({ action: 'unsubscribe', endpoint: sub.endpoint });
  } catch (error) {
    console.warn('Could not remove the expired push endpoint from the server:', error);
  }
}

// Manage page: tell everyone who asked, after slots go from full (or hidden) to open.
export const sendCommissionAlert = (test = false) => call({ action: 'notify', ...(test ? { test: true } : {}) });
