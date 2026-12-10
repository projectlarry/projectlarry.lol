import { useEffect, useState } from 'react';
import { alertsAvailable, hasAlert, syncAlert, turnOnAlert, turnOffAlert } from '@/lib/commissionAlerts';

// Bell next to "Commission slots full". Uses the same compact button treatment as the footer controls.
export default function CommissionAlert() {
  const [available, setAvailable] = useState(false);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [permission, setPermission] = useState('default');

  useEffect(() => {
    let active = true;

    const checkStatus = async () => {
      const supported = alertsAvailable();
      if (!active) return;
      setAvailable(supported);

      if (!supported) return;

      const currentPermission = Notification.permission;
      setPermission(currentPermission);
      try {
        const subscribed = await hasAlert();
        if (active) setOn(subscribed);
        if (subscribed) syncAlert().catch((error) => console.warn('Could not re-save the notification subscription:', error));
      } catch {
        if (active) setOn(false);
      }
    };

    checkStatus();
    return () => { active = false; };
  }, []);

  if (!available) return null;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (on) {
        await turnOffAlert();
        setOn(false);
        setPermission(Notification.permission);
      } else {
        const result = await turnOnAlert();
        if (result === 'blocked') {
          setPermission(Notification.permission);
          window.alert("Notifications are blocked for this site. Allow them in your browser's site settings, then try again.");
        } else {
          setOn(true);
          setPermission('granted');
        }
      }
    } catch (error) {
      console.error('Commission notification toggle failed:', error);
      // Full details stay in the console above; visitors get a plain message instead of a raw server error.
      window.alert("That didn't work. Your notification subscription couldn't be saved. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  const label = on
    ? 'Notifications enabled'
    : permission === 'denied'
      ? 'Notifications blocked by browser'
      : 'Notify me when commissions open';

  const description = on
    ? "Notifications are enabled in this browser. Click to turn them off."
    : permission === 'denied'
      ? "Notifications are blocked in your browser's site settings. Allow them there, then try again."
      : 'Get a browser notification when a commission slot opens.';

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={on}
      aria-label={on ? 'Turn off commission notifications' : label}
      data-tip={on ? 'Notifications on' : permission === 'denied' ? 'Notifications blocked' : 'Notify me'}
      data-tip-text={description}
      className={`relative -my-1 flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[#1C1C1E] disabled:cursor-wait disabled:opacity-60 ${on ? 'text-[#F5F5F7]' : 'text-[#8E8E93] hover:text-[#F5F5F7]'}`}
    >
      <i className={`bi ${on ? 'bi-bell-fill' : 'bi-bell'} text-xs`} aria-hidden="true" />
      {on && (
        <span
          className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[#34C759]"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
