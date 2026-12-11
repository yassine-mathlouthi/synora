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
import { skipToken, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { motion } from 'motion/react';
import { pressable } from '@/lib/motion';
import { researchApi, useHealth } from '@/features/research/api';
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
    <section className="card space-y-3 p-4">
      <h2 className="section-title flex items-center gap-2">
        <Palette size={18} className="text-accent" />
        Appearance
      </h2>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {themes.map(({ value, icon: Icon }) => {
          const selected = mounted && theme === value;
          return (
            <motion.button
              {...pressable}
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
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
function ProviderStatus() {
  const recent = useQuery({
    queryKey: ['research'],
    queryFn: () => researchApi.list(),
  });
  const latest = recent.data?.[0];
  const detail = useQuery({
    queryKey: ['run', latest?.id],
    queryFn: latest?.status === 'failed' ? () => researchApi.get(latest.id) : skipToken,
  });
  const error = latest?.status === 'failed' ? detail.data?.error : null;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
        OpenAI
        <span className="flex items-center gap-1.5 rounded-full bg-soft px-2 py-1 text-xs text-muted">
          <i className="size-1.5 rounded-full bg-muted" />
          No live check
        </span>
      </div>
      {recent.isPending || detail.isFetching ? (
        <p role="status" className="skeleton h-6 rounded-lg bg-soft">
          <span className="sr-only">Checking latest run…</span>
        </p>
      ) : error && /openai/i.test(error) ? (
        <Link
          href={`/research/${latest?.id}`}
          className="block rounded-lg bg-warning/10 p-2.5 text-xs leading-5 text-warning hover:underline"
        >
          Last run · {error} →
        </Link>
      ) : (
        <p className="text-xs leading-5 text-muted">
          {recent.isError || detail.isError
            ? 'Recent provider history is unavailable.'
            : 'The system check covers the API and database only.'}
        </p>
      )}
    </>
  );
}
function SystemStatus() {
  const health = useHealth();
  return (
    <section className="card space-y-3 p-4">
      <h2 className="section-title flex items-center gap-2">
        <Database size={18} className="text-cyan" />
        System status
      </h2>
      <div role="status" className="flex items-center gap-2 text-sm">
        <span
          className={cn(
            'size-2 rounded-full',
            health.isFetching
              ? 'bg-warning'
              : health.isError
                ? 'bg-danger'
                : 'bg-success',
          )}
        />
        {health.isFetching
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
        {health.isFetching
          ? 'Checking…'
          : health.isError
            ? 'Retry'
            : 'Check again'}
      </Button>
      {!health.isFetching && health.isSuccess && (
        <span className="ml-3 text-xs text-muted">
          Checked{' '}
          {new Date(health.dataUpdatedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      )}
    </section>
  );
}
export default function SettingsPage() {
  const [depth, setDepth] = usePreference('depth', 'focused');
  const [recent, setRecent] = usePreference('recent', 'on');
  const [saved, setSaved] = useState(0);
  const notify = () => setSaved((n) => Math.max(0, n) + 1);
  return (
    <div className="mx-auto max-w-[960px] space-y-4">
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
      <div className="grid items-start gap-3 lg:grid-cols-[1.35fr_1fr]">
        <div className="grid min-w-0 gap-3">
          <Appearance saved={notify} />
          <section className="card space-y-3 p-4">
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
        <div className="grid gap-3">
          <SystemStatus />
          <section className="card space-y-3 p-4">
            <h2 className="section-title flex items-center gap-2">
              <Cpu size={18} className="text-accent" />
              AI provider
            </h2>
            <ProviderStatus />
            <div className="border-t border-line pt-3">
              <h3 className="text-sm font-medium">Model configuration</h3>
              <p className="mt-1 text-xs leading-5 text-muted">
                GPT-6 Luna is the default. The active model and credentials are
                managed on the server.
              </p>
            </div>
          </section>
          <UsageCard />
        </div>
      </div>
    </div>
  );
}
