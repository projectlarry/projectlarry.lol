import { useState, useEffect } from 'react';

const DISCORD_ID = '961408101616058468';

const STATUS = {
  online: {
    color: 'bg-[#23A55A]',
    label: 'Available for commissions',
  },
  idle: {
    color: 'bg-[#F0B232]',
    label: 'Away',
  },
  dnd: {
    color: 'bg-[#F23F43]',
    label: 'Busy',
  },
  offline: {
    color: 'bg-[#80848E]',
    label: 'Offline',
  },
};

export default function DiscordStatus() {
  const [status, setStatus] = useState('offline');

  useEffect(() => {
    let active = true;

    const poll = async () => {
      try {
        const response = await fetch(
          `https://api.lanyard.rest/v1/users/${DISCORD_ID}`
        );

        const json = await response.json();

        if (active && json.success && json.data?.discord_status) {
          setStatus(json.data.discord_status);
        }
      } catch {
        // Keep the last known status.
      }
    };

    poll();
    const interval = setInterval(poll, 15000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const current = STATUS[status] || STATUS.offline;

  return (
    <span className="inline-flex items-center gap-1.5" title={current.label}>
      <span className="relative flex h-2 w-2">
        {status === 'online' && (
          <span className={`absolute inline-flex h-full w-full rounded-full ${current.color} opacity-60 animate-ping-slow`} />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${current.color}`} />
      </span>
      <span className="text-[10px] text-[#8E8E93]">
        {current.label}
      </span>
    </span>
  );
}
