'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  CircleCheck,
  Layers,
  Plus,
  ScanLine,
} from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { isActive, researchApi } from '@/features/research/api';
import { LoadingRows, ProjectList } from '@/features/research/project-list';
import { UsageCard } from '@/features/research/usage-card';

export default function Overview() {
  const runs = useQuery({
    queryKey: ['research'],
    queryFn: () => researchApi.list(),
    refetchInterval: 10_000,
  });
  const projects = runs.data ?? [];
  const metrics = [
    { label: 'Recent investigations', value: projects.length, icon: Layers },
    {
      label: 'Active investigations',
      value: projects.filter((run) => isActive(run.status)).length,
      icon: Activity,
    },
    {
      label: 'Completed reports',
      value: projects.filter((run) => run.status === 'completed').length,
      icon: CircleCheck,
    },
  ];
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Intelligence studio</p>
        <h1 className="page-title">Research overview</h1>
        <p className="mt-2 text-sm text-muted">
          Manage investigations, inspect evidence, and see how your agents work.
        </p>
      </div>
      <section className="relative isolate overflow-hidden rounded-xl bg-[#123832] p-6 text-white sm:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 -z-10 w-1/2 opacity-55 [mask-image:linear-gradient(to_right,transparent,black)]"
          style={{
            backgroundImage: 'radial-gradient(#86d9b9 1px, transparent 1px)',
            backgroundSize: '15px 15px',
          }}
        />
        <ScanLine
          aria-hidden="true"
          className="absolute -right-4 -bottom-14 -z-10 hidden size-64 rotate-12 text-[#3f806e] lg:block"
          strokeWidth={0.7}
        />
        <p className="mb-3 text-[10px] font-bold tracking-[.16em] text-[#9fe5c9] uppercase">
          Evidence-led business research
        </p>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          What do you want to investigate?
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-6 text-[#c9e3dc]">
          Give the agent team a market, company, or business idea. Follow the
          investigation live, then review the findings and the evidence behind
          them.
        </p>
        <Link
          href="/new"
          className={buttonVariants({
            className: 'mt-5 bg-[#caf6e4] text-[#123832] hover:bg-white',
          })}
        >
          <Plus /> Start research
        </Link>
      </section>
      <section
        aria-label="Workspace activity and usage"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map(({ label, value, icon: Icon }) => (
          <div
            className="card flex items-start justify-between gap-2 p-4 sm:p-5"
            key={label}
          >
            <div>
              <p className="text-xs font-semibold text-muted">{label}</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums">
                {runs.data ? value : '—'}
              </p>
            </div>
            <div className="grid size-9 place-items-center rounded-lg bg-tint text-accent">
              <Icon size={16} />
            </div>
          </div>
        ))}
        <UsageCard />
      </section>
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="section-title">Recent projects</h2>
            <p className="mt-0.5 text-xs text-muted">
              Latest activity in your workspace
            </p>
          </div>
          <Link
            href="/history"
            className={buttonVariants({ variant: 'ghost' })}
          >
            View history <ArrowRight />
          </Link>
        </div>
        {runs.isPending ? (
          <LoadingRows />
        ) : runs.error ? (
          <p role="alert" className="p-5 text-sm text-danger">
            {runs.error.message}
          </p>
        ) : (
          <ProjectList
            projects={projects.slice(0, 6)}
            empty="Start a research project to see its activity here."
          />
        )}
      </section>
    </div>
  );
}
