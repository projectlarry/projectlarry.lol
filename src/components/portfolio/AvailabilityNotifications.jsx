import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!supported || !supabase || !import.meta.env.VITE_VAPID_PUBLIC_KEY || Notification.permission !== 'granted') return;
    navigator.serviceWorker.getRegistration('/sw.js').then(async registration => {
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) return;
      const { error } = await supabase.functions.invoke('commission-notifications', {
        body: { action: 'subscribe', subscription: subscription.toJSON() }
      });
      if (!error) setState('done');
    }).catch(() => {});
  }, [supported]);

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
    <div className="mt-1">
      <button
        type="button"
        onClick={enable}
        disabled={state === 'loading' || state === 'done'}
        className="flex items-center gap-1.5 py-1 text-[11px] text-[#77777D] transition hover:text-[#F5F5F7] disabled:cursor-default disabled:opacity-80"
      >
        <i className={`bi ${state === 'done' ? 'bi-bell-fill' : 'bi-bell'} text-[10px]`} aria-hidden="true" />
        {state === 'loading' ? 'Enabling notifications…' : state === 'done' ? 'Notifications enabled' : 'Notify me when commissions open'}
      </button>
      {message && <p className="mt-1 max-w-xs text-[10px] leading-relaxed text-[#8E8E93]">{message}</p>}
    </div>
  );
}
