'use client';

import { Cpu, Monitor } from 'lucide-react';
import { useTheme } from 'next-themes';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="max-w-3xl space-y-5">
      <header>
        <p className="eyebrow mb-2">Workspace preferences</p>
        <h1 className="page-title">Settings</h1>
        <p className="mt-2 text-sm text-muted">
          Choose an appearance and review how inference is configured.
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
      <section className="card space-y-3 p-5">
        <h2 className="section-title flex gap-2">
          <Cpu size={19} className="text-accent" /> OpenAI inference
        </h2>
        <p className="text-sm leading-6 text-muted">
          Research uses OpenAI. The default model is GPT-6 Luna, a low-cost
          model for focused tasks. The configured <code>OPENAI_MODEL</code> and
          API key stay on the server.
        </p>
        <p className="text-sm leading-6 text-muted">
          Focused research uses fewer specialists. Look in the execution trace
          for reported agent token counts.
        </p>
      </section>
    </div>
  );
}
