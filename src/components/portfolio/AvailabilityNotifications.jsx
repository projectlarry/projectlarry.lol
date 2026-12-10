import { useState } from 'react';
import { supabase } from '@/lib/supabase';

function decodeKey(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

export default function AvailabilityNotifications() {
  const [state, setState] = useState('idle');
  const [message, setMessage] = useState('');
  const supported = typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;

  async function enable() {
    if (!supported || !supabase || !import.meta.env.VITE_VAPID_PUBLIC_KEY) {
      setMessage('Notifications are not configured yet.');
      return;
    }
    setState('loading');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setState('idle');
        setMessage(permission === 'denied' ? 'Notifications are blocked. Change this site’s permission in your browser settings.' : 'Permission was not granted.');
        return;
      }
      const registration = await navigator.serviceWorker.register('/sw.js');
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeKey(import.meta.env.VITE_VAPID_PUBLIC_KEY)
        });
      }
      const { error } = await supabase.functions.invoke('commission-notifications', {
        body: { action: 'subscribe', subscription: subscription.toJSON() }
      });
      if (error) throw error;
      setState('done');
      setMessage('You’ll get a notification when commissions reopen.');
    } catch (error) {
      setState('idle');
      setMessage(error.message || 'Could not enable notifications. Please try again.');
    }
  }

  if (!supported) return null;
  return (
    <div className="mt-2">
      <button type="button" onClick={enable} disabled={state === 'loading' || state === 'done'} className="flex items-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.035] px-3 py-2 text-xs text-[#C7C7CC] transition hover:border-white/20 hover:bg-white/[0.07] disabled:opacity-60">
        <i className="bi bi-bell" aria-hidden="true" />
        {state === 'loading' ? 'Enabling notifications…' : state === 'done' ? 'Notifications enabled' : 'Notify me when commissions open'}
      </button>
      {message && <p className="mt-2 max-w-xs text-[11px] leading-relaxed text-[#8E8E93]">{message}</p>}
    </div>
  );
}
