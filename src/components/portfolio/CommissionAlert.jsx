import { useEffect, useState } from 'react';
import { alertsAvailable, hasAlert, turnOnAlert, turnOffAlert } from '@/lib/commissionAlerts';

// Bell next to "Commission slots full". Same look as the copy-username button in the footer.
export default function CommissionAlert() {
  const [available] = useState(alertsAvailable);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (available) hasAlert().then(setOn).catch(() => {});
  }, [available]);

  if (!available) return null;

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (on) {
        await turnOffAlert();
        setOn(false);
      } else if ((await turnOnAlert()) === 'blocked') {
        window.alert("Notifications are blocked for this site. Allow them in your browser's site settings, then try again.");
      } else {
        setOn(true);
      }
    } catch {
      window.alert("That didn't work. Try again in a moment.");
    }
    setBusy(false);
  };

  return (
    <button
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Turn off commission notifications' : 'Notify me when commissions open'}
      data-tip={on ? 'Notifications on' : 'Notify me'}
      data-tip-text={on ? "You'll get a notification when a slot opens. Click to turn it off." : 'Get a browser notification when a slot opens.'}
      className="-my-1 flex h-6 w-6 items-center justify-center rounded-md text-[#8E8E93] transition-colors hover:bg-[#1C1C1E] hover:text-[#F5F5F7]"
    >
      <i className={`bi ${on ? 'bi-bell-fill' : 'bi-bell'} text-xs`} aria-hidden="true" />
    </button>
  );
}
