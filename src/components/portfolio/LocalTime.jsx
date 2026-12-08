import { useEffect, useState } from 'react';

// Change this to your own timezone (IANA name), e.g. 'America/Los_Angeles' or 'Europe/London'.
const TIMEZONE = 'America/Indiana/Indianapolis';

const format = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: TIMEZONE,
  timeZoneName: 'short',
});

export default function LocalTime() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="hidden items-center gap-2 sm:flex">
      <span className="h-[3px] w-[3px] rounded-full bg-white/25" aria-hidden="true" />
      <span
        data-tip="My local time"
        data-tip-text="So you know when I'm likely to reply."
        className="text-xs tabular-nums text-[#8E8E93]"
      >
        {format.format(now)}
      </span>
    </span>
  );
}
