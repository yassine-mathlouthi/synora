'use client';

import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowRight, CircleCheck, Layers, Plus } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { isActive, researchApi } from '@/features/research/api';
import { LoadingRows, ProjectList } from '@/features/research/project-list';
import { UsageCard } from '@/features/research/usage-card';

function WorkflowMotif() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 370 170"
      className="absolute right-5 bottom-1 -z-10 hidden w-64 lg:block xl:w-85"
    >
      <g fill="none" stroke="var(--nav-line)" strokeWidth="2">
        <path d="M66 86h20q18 0 18-18V56q0-18 18-18h21m-77 48h77m-77 0h20q18 0 18 18v12q0 18 18 18h21m62-96h24q20 0 20 20v8q0 20 20 20h18m-82 0h82m-82 48h24q20 0 20-20v-8q0-20 20-20h18" />
        <rect
          x="13"
          y="64"
          width="53"
          height="44"
          rx="10"
          fill="var(--nav-active)"
        />
        <rect
          x="143"
          y="20"
          width="62"
          height="36"
          rx="8"
          fill="var(--nav-active)"
        />
        <rect
          x="143"
          y="68"
          width="62"
          height="36"
          rx="8"
          fill="var(--nav-active)"
        />
        <rect
          x="143"
          y="116"
          width="62"
          height="36"
          rx="8"
          fill="var(--nav-active)"
        />
        <rect
          x="287"
          y="64"
          width="64"
          height="44"
          rx="10"
          fill="var(--nav-active)"
        />
      </g>
      <g
        fill="none"
        stroke="var(--action)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      >
        <path d="M33 86h13m-6-6 6 6-6 6m118-6h8l4-8 6 16 4-8h9m123 0 5 5 10-10" />
        <circle cx="143" cy="86" r="3" fill="var(--action)" />
        <circle cx="287" cy="86" r="3" fill="var(--action)" />
      </g>
      <path
        d="M162 38h24m-24 96h24"
        stroke="var(--nav-muted)"
        strokeLinecap="round"
        opacity=".65"
      />
    </svg>
  );
}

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
      <section className="relative isolate overflow-hidden rounded-xl border border-nav-line bg-nav p-6 text-nav-ink sm:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 -z-10 w-1/2 opacity-60 [background-image:radial-gradient(var(--nav-line)_1px,transparent_1px)] [background-size:15px_15px] [mask-image:linear-gradient(to_right,transparent,black)]"
        />
        <WorkflowMotif />
        <p className="mb-3 text-[10px] font-bold tracking-[.16em] text-action uppercase">
          Evidence-led business research
        </p>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          What do you want to investigate?
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-nav-muted">
          Give the agent team a market, company, or business idea. Follow the
          investigation live, then review the findings and the evidence behind
          them.
        </p>
        <Link href="/new" className={buttonVariants({ className: 'mt-5' })}>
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
