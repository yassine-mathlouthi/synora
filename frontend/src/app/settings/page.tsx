'use client';
import { useTheme } from 'next-themes';
import {
  Check,
  Cpu,
  Database,
  Layers,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Settings2,
  Sun,
} from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { useHealth } from '@/features/research/api';
import { usePreference } from '@/features/research/preferences';
import { UsageCard } from '@/features/research/usage-card';
import './settings.css';
import { cn } from '@/lib/utils';

const themes = [
  { value: 'dark', icon: Moon },
  { value: 'light', icon: Sun },
  { value: 'system', icon: Monitor },
];
const subscribe = () => () => {};
function Appearance({ saved }: { saved: () => void }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return (
    <section className="card space-y-4 p-5">
      <h2 className="section-title flex items-center gap-2">
        <Palette size={18} className="text-accent" />
        Appearance
      </h2>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {themes.map(({ value, icon: Icon }) => {
          const selected = mounted && theme === value;
          return (
            <button
              key={value}
              aria-pressed={selected}
              className={cn(
                'rounded-xl border border-line p-2 text-left hover:border-accent',
                selected && 'border-accent bg-tint',
              )}
              onClick={() => {
                setTheme(value);
                saved();
              }}
            >
              <span className={cn('preview', `preview-${value}`)} aria-hidden>
                <i />
                <i />
                <i />
              </span>
              <span className="mt-2 flex items-center gap-1.5 px-0.5 text-xs font-medium capitalize sm:px-1.5 sm:text-sm">
                <Icon size={15} className="max-sm:hidden" />
                {value}
                {selected && (
                  <Check className="ml-auto text-accent" size={15} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
function SystemStatus() {
  const health = useHealth();
  return (
    <section className="card space-y-4 p-5">
      <h2 className="section-title flex items-center gap-2">
        <Database size={18} className="text-cyan" />
        System status
      </h2>
      <div role="status" className="flex items-center gap-2 text-sm">
        <span
          className={cn(
            'size-2 rounded-full',
            health.isPending
              ? 'bg-warning'
              : health.isError
                ? 'bg-danger'
                : 'bg-success',
          )}
        />
        {health.isPending
          ? 'Checking services…'
          : health.isError
            ? 'Readiness check failed'
            : 'API and database online'}
      </div>
      {health.isError && (
        <p className="text-xs leading-5 text-danger">
          Check that the research API and database are running, then retry.
        </p>
      )}
      <Button
        variant="outline"
        disabled={health.isFetching}
        onClick={() => void health.refetch()}
      >
        <RefreshCw className={health.isFetching ? 'animate-spin' : ''} />
        {health.isFetching ? 'Checking…' : 'Check again'}
      </Button>
    </section>
  );
}
export default function SettingsPage() {
  const [depth, setDepth] = usePreference('depth', 'focused');
  const [recent, setRecent] = usePreference('recent', 'on');
  const [saved, setSaved] = useState(0);
  const notify = () => setSaved((n) => Math.max(0, n) + 1);
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="eyebrow mb-2">Workspace preferences</p>
          <h1 className="page-title">Settings</h1>
        </div>
        <span role="status" className="text-xs text-muted">
          {saved < 0 ? (
            <span className="text-danger">Browser storage is unavailable.</span>
          ) : saved ? (
            <span
              key={saved}
              className="flex animate-[enter_.28s_ease] items-center gap-1 text-success"
            >
              <Check size={14} />
              Saved on this device
            </span>
          ) : (
            'Changes save automatically'
          )}
        </span>
      </header>
      <div className="grid items-start gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="grid min-w-0 gap-4">
          <Appearance saved={notify} />
          <section className="card space-y-4 p-5">
            <h2 className="section-title flex items-center gap-2">
              <Settings2 size={18} className="text-accent" />
              General
            </h2>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span id="recent">Show recent research in navigation</span>
              <button
                role="switch"
                aria-labelledby="recent"
                aria-checked={recent === 'on'}
                className="h-6 w-11 shrink-0 rounded-full bg-soft p-1 aria-checked:bg-action"
                onClick={() => {
                  if (!setRecent(recent === 'on' ? 'off' : 'on'))
                    return setSaved(-1);
                  notify();
                }}
              >
                <span
                  className={cn(
                    'block size-4 rounded-full bg-muted transition-transform',
                    recent === 'on' && 'translate-x-5 bg-white',
                  )}
                />
              </button>
            </div>
            <h2 className="section-title flex items-center gap-2 border-t border-line pt-4">
              <Layers size={18} className="text-accent" />
              Research depth
            </h2>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1">
              {['focused', 'standard'].map((value) => (
                <button
                  key={value}
                  className="rounded-lg p-2 text-sm font-medium text-muted capitalize aria-pressed:bg-tint aria-pressed:text-accent"
                  aria-pressed={depth === value}
                  onClick={() => {
                    if (!setDepth(value)) return setSaved(-1);
                    notify();
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
            <p className="text-xs leading-5 text-muted">
              New briefs will use up to {depth === 'focused' ? 'two' : 'four'}{' '}
              specialists. You can override this for each investigation.
            </p>
          </section>
        </div>
        <div className="grid gap-4">
          <SystemStatus />
          <section className="card space-y-3 p-5">
            <h2 className="section-title flex items-center gap-2">
              <Cpu size={18} className="text-accent" />
              AI provider
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
              OpenAI
              <span
                className="rounded-full bg-soft px-2 py-1 text-xs text-muted"
                title="The health endpoint checks database connectivity only"
              >
                Availability unverified
              </span>
            </div>
            <div className="border-t border-line pt-3">
              <h3 className="text-sm font-medium">Model configuration</h3>
              <p className="mt-1 text-xs leading-5 text-muted">
                GPT-6 Luna is the default. The active model and credentials are
                managed on the server. Provider errors appear in each run’s
                timeline.
              </p>
            </div>
          </section>
          <UsageCard />
        </div>
      </div>
    </div>
  );
}
