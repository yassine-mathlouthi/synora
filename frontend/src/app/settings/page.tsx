'use client';

import { Cpu, Monitor } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import {
  initialProvider,
  preferredProvider,
  setPreferredProvider,
  subscribePreferences,
} from '@/features/research/preferences';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const provider = useSyncExternalStore(
    subscribePreferences,
    preferredProvider,
    initialProvider,
  );
  return (
    <div className="max-w-3xl space-y-5">
      <header>
        <p className="eyebrow mb-2">Workspace preferences</p>
        <h1 className="page-title">Settings</h1>
        <p className="mt-2 text-sm text-muted">
          Choose an appearance and a default provider for this browser.
        </p>
      </header>
      <section className="card space-y-4 p-5">
        <h2 className="section-title flex gap-2">
          <Monitor size={19} className="text-accent" /> Appearance
        </h2>
        <div>
          <label htmlFor="theme" className="field-label">
            Color theme
          </label>
          <select
            id="theme"
            className="field max-w-64"
            value={theme ?? 'system'}
            onChange={(event) => setTheme(event.target.value)}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </section>
      <section className="card space-y-4 p-5">
        <h2 className="section-title flex gap-2">
          <Cpu size={19} className="text-accent" /> Inference
        </h2>
        <div>
          <label htmlFor="provider" className="field-label">
            Preferred provider
          </label>
          <select
            id="provider"
            className="field max-w-64"
            value={provider}
            onChange={(event) => setPreferredProvider(event.target.value)}
          >
            <option value="">Server default</option>
            <option value="ollama">Ollama (local)</option>
            <option value="openai">OpenAI (cloud)</option>
          </select>
        </div>
        <p className="text-sm leading-6 text-muted">
          Set model names with <code>OPENAI_MODEL</code> or{' '}
          <code>OLLAMA_MODEL</code>, and point <code>OLLAMA_BASE_URL</code> to
          your Ollama server in the backend environment. API keys stay on the
          server. Per-agent token counts are available in the execution trace
          when the provider reports them.
        </p>
      </section>
    </div>
  );
}
