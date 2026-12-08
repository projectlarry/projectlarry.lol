
import { useState } from 'react';
import { motion } from 'framer-motion';

const CHECKMARK_URL = 'https://media.db.com/images/public/user_6a5492104b5c03d6709c742f/513f87ff9_CheckMark.png';
const DISCORD_URL = 'https://media.db.com/images/public/user_6a5492104b5c03d6709c742f/e6960ce0b_Discord-Symbol-White.png';

export default function IntroOverlay({ content, loading, onEnter }) {
  const checkmark = content?.checkmark_image || CHECKMARK_URL;
  const discordIcon = content?.discord_icon || DISCORD_URL;
  const siteName = content?.site_name || 'project larry.';
  const rawDiscordUsername = content?.discord_username || '';
  const discordUsername = /asterisk/i.test(rawDiscordUsername) ? '' : rawDiscordUsername;
  const [loaded, setLoaded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
      onClick={onEnter}
      className="fixed inset-0 z-[60] flex cursor-pointer flex-col items-center justify-center bg-[#0A0A0B]"
    >
      {/* Center brand mark */}
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: !loading && loaded ? 1 : 0, y: !loading && loaded ? 0 : 16, scale: !loading && loaded ? 1 : 0.97 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-center gap-1.5"
      >
        <span className="text-lg font-semibold tracking-[0.05em] text-[#F5F5F7]">{siteName}</span>
        <img
          src={checkmark}
          alt="Verified"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className="h-4 w-4"
        />
      </motion.div>

      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mt-4 text-xs text-[#F5F5F7]/40"
      >
        Click to Continue
      </motion.p>

      {/* Footer */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
        <img src={discordIcon} alt="Discord" className="h-3.5 w-3.5 object-contain" />
        <span className="text-xs text-[#F5F5F7]/70">{discordUsername}</span>
      </div>
    </motion.div>
  );
}