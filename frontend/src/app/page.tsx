'use client';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  CheckCheck,
  Layers,
  Coins,
  Wallet,
  History,
} from 'lucide-react';
import Link from 'next/link';
import {
  motion,
  useMotionValue,
  useTransform,
  animate,
  useReducedMotion,
} from 'motion/react';
import { useEffect } from 'react';
import { Reveal } from '@/components/transition';
import { isActive, researchApi } from '@/features/research/api';
import { Composer } from '@/features/research/composer';
import { useWorkspaceUsage } from '@/features/research/usage-card';
import {
  LoadingRows,
  ProjectList,
  QueryError,
} from '@/features/research/project-list';

function Counter({ value }: { value: number }) {
  const number = useMotionValue(value);
  const reduced = useReducedMotion();
  const formatted = useTransform(number, (n) =>
    Math.round(n).toLocaleString('en'),
  );
  useEffect(() => {
    const controls = animate(number, value, { duration: reduced ? 0 : 0.45 });
    return () => controls.stop();
  }, [number, value, reduced]);
  return <motion.span>{formatted}</motion.span>;
}
export default function Overview() {
  const runs = useQuery({
    queryKey: ['research'],
    queryFn: () => researchApi.list(),
    refetchInterval: 10000,
  });
  const { usage, spend, fallback, unpriced } = useWorkspaceUsage();
  const data = runs.data;
  const stats = [
    {
      title: data?.length === 30 ? 'Recent investigations' : 'Investigations',
      value: data?.length,
      icon: Layers,
      color: 'var(--accent)',
    },
    {
      title: 'Active sessions',
      value: data?.filter((r) => isActive(r.status)).length,
      icon: Activity,
      color: 'var(--cyan)',
    },
    {
      title: 'Completed reports',
      value: data?.filter((r) => r.status === 'completed').length,
      icon: CheckCheck,
      color: 'var(--success)',
    },
    {
      title: 'API tokens',
      value: usage.data && usage.data.input_tokens + usage.data.output_tokens,
      icon: Coins,
      color: 'var(--warning)',
    },
    {
      title: 'Estimated API cost',
      value: spend,
      icon: Wallet,
      color: 'var(--success)',
    },
  ];
  return (
    <>
      <Composer />
      <section
        className="grid grid-cols-2 gap-3 lg:grid-cols-5"
        aria-label="Workspace metrics"
      >
        {stats.map(({ title, value, icon: Icon, color }, i) => (
          <Reveal key={title} delay={i * 0.05}>
            <div
              style={{ '--tone': color } as React.CSSProperties}
              className="metric card flex h-full flex-wrap items-center gap-3 p-3"
            >
              <span
                className="grid size-10 place-items-center rounded-xl"
                style={{
                  color,
                  background: 'color-mix(in srgb,currentColor 11%,transparent)',
                }}
              >
                <Icon size={19} />
              </span>
              <div>
                <h2 className="text-xs font-medium text-muted">{title}</h2>
                <p className="mt-1 text-2xl leading-7 font-semibold tracking-tight tabular-nums">
                  {typeof value === 'number' ? <Counter value={value} /> : value ?? '—'}
                </p>
              </div>
            </div>
          </Reveal>
        ))}
      </section>
      {(fallback || unpriced > 0) && (
        <p className="mt-2 text-xs text-muted">
          {unpriced > 0 && `Calls without pricing: ${unpriced}. `}
          {fallback && 'Using the ECB rate from 11 Dec 2026.'}
        </p>
      )}
      {data?.length === 30 && (
        <p className="mt-2 text-xs text-muted">
          Session counts cover the latest 30 investigations. Tokens cover the
          full workspace.
        </p>
      )}
      <section className="mt-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="section-title flex items-center gap-2">
            <History size={18} className="text-accent" />
            Research activity
          </h2>
          <Link
            href="/history"
            className="flex items-center gap-2 text-xs font-medium text-accent hover:underline"
          >
            View history <ArrowRight size={14} />
          </Link>
        </div>
        <div className="card overflow-hidden">
          {runs.isPending ? (
            <LoadingRows />
          ) : runs.error ? (
            <QueryError error={runs.error} retry={runs.refetch} />
          ) : (
            <ProjectList projects={data?.slice(0, 5) ?? []} preview />
          )}
        </div>
      </section>
    </>
  );
}
