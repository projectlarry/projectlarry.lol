import { useSyncExternalStore } from 'react';

// Favorited project ids, kept in this browser only. Shared by the page and the right-click menu.
const KEY = 'favorites';

const read = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
};

let ids = read();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

const subscribe = (fn) => {
  listeners.add(fn);
  // Stay in step with other open tabs.
  const onStorage = (e) => {
    if (e.key !== KEY) return;
    ids = read();
    emit();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('storage', onStorage);
  };
};

export const isFavorite = (id) => ids.includes(id);

export function toggleFavorite(id) {
  ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // storage blocked: still works until the page is closed
  }
  emit();
}

export function useFavorites() {
  return [useSyncExternalStore(subscribe, () => ids), toggleFavorite];
}
