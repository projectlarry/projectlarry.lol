import { useState, useEffect } from 'react';

const STATUS = {
  online: { color: 'bg-[#23A55A]', label: 'Available for commissions' },
  idle: { color: 'bg-[#F0B232]', label: 'Away' },
  dnd: { color: 'bg-[#F23F43]', label: 'Busy' },
  offline: { color: 'bg-[#80848E]', label: 'Offline' },
};

export default function DiscordStatus({ discordLink }) {
  const [status, setStatus] = useState('offline');

  useEffect(() => {
    const match = (discordLink || '').match(/discord\.com\/users\/(\d+)/);
    if (!match) return;
    const id = match[1];
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`https://api.lanyard.rest/api/v1/users/${id}`);
        const json = await res.json();
        if (active && json.success) setStatus(json.data.discord_status);
      } catch {
        /* ignore — keep last known status */
      }
    };
    poll();
    const t = setInterval(poll, 30000);
    return () => { active = false; clearInterval(t); };
  }, [discordLink]);

  const s = STATUS[status] || STATUS.offline;
  const online = status === 'online';

  return (
    <span className="inline-flex items-center gap-1.5" title={s.label}>
      <span className="relative flex h-2 w-2">
        {online && <span className={`absolute inline-flex h-full w-full rounded-full ${s.color} opacity-60 animate-ping-slow`} />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${s.color}`} />
      </span>
      <span className="text-[10px] text-[#8E8E93]">{s.label}</span>
    </span>
  );
}