import type { Provider } from './types';

const key = 'researchai-preferred-provider';
const changeEvent = 'researchai-preferences-change';

export function preferredProvider(): Provider | '' {
  try {
    const value = localStorage.getItem(key);
    return value === 'openai' || value === 'ollama' ? value : '';
  } catch {
    return '';
  }
}

export function setPreferredProvider(value: string) {
  if (value === 'openai' || value === 'ollama')
    localStorage.setItem(key, value);
  else localStorage.removeItem(key);
  window.dispatchEvent(new Event(changeEvent));
}

export function subscribePreferences(notify: () => void) {
  window.addEventListener(changeEvent, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(changeEvent, notify);
    window.removeEventListener('storage', notify);
  };
}

export const initialProvider = () => '' as const;
