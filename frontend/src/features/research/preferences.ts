import { useSyncExternalStore } from 'react';
function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}
export function usePreference(name: string, initial: string) {
  const key = `synora:${name}`;
  const current = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) ?? initial,
    () => initial,
  );
  function save(value: string) {
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event('storage'));
  }
  return [current, save] as const;
}
