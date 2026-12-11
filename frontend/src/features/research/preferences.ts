import { useSyncExternalStore } from 'react';
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('synora-preference', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('synora-preference', callback);
  };
}
export function usePreference(name: string, initial: string) {
  const key = `synora:${name}`;
  const current = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) ?? initial;
      } catch {
        return initial;
      }
    },
    () => initial,
  );
  function save(value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      return false;
    }
    window.dispatchEvent(new Event('synora-preference'));
    return true;
  }
  return [current, save] as const;
}
