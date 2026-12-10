import { useEffect, useState } from 'react';

// Favorited project ids, kept in this browser only.
const KEY = 'favorites';

const read = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

export function useFavorites() {
  const [ids, setIds] = useState(read);

  // Stay in step with other open tabs.
  useEffect(() => {
    const onStorage = (e) => e.key === KEY && setIds(read());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggle = (id) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // storage blocked: still works until the page is closed
      }
      return next;
    });
  };

  return [ids, toggle];
}
