import { ArrowUpRight, FileSearch, Radio, RotateCw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { researchApi, isActive } from './api';
import { useAgentEvents } from './use-agent-events';
import { agents } from './agents';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { cn, formatDate } from '@/lib/utils';
import type { RunStatus, RunSummary } from './types';

export function Status({ status }: { status: RunStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-xs font-semibold capitalize text-muted',
        status === 'completed'
          ? 'bg-success/10 text-success'
          : status === 'running'
            ? 'bg-tint text-accent'
            : status === 'failed'
              ? 'bg-danger/10 text-danger'
              : '',
      )}
    >
      <span
        className={cn(
          'size-1.5 rounded-full bg-current',
          status === 'running' && 'animate-pulse',
        )}
      />
      {status}
    </span>
  );
}

export function ProjectList({
  projects,
  preview = false,
  empty = 'Your research history starts here.',
}: {
  preview?: boolean;
  projects: RunSummary[];
  empty?: string;
}) {
  if (!projects.length)
    return (
      <div className="flex min-h-36 flex-col items-center justify-center gap-2 px-5 py-6 text-center text-sm text-muted">
        <span className="grid size-11 place-items-center rounded-xl bg-tint text-accent">
          <FileSearch size={21} />
        </span>
        {empty}
        <Link className="text-accent hover:underline" href="/new">
          Create a research brief →
        </Link>
      </div>
    );
  return (
    <ul className="divide-y divide-line">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            href={`/research/${project.id}`}
            className="flex items-center justify-between gap-3 px-4 py-3 group hover:bg-soft focus-visible:outline-offset-[-3px] sm:px-5"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-soft text-accent sm:grid">
                {isActive(project.status) ? (
                  <Radio size={16} className="text-cyan" />
                ) : (
                  <FileSearch size={16} />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {project.title}
                </span>
                {preview && <Preview project={project} />}
                <time
                  dateTime={project.created_at}
                  className="text-xs text-muted sm:hidden"
                >
                  {formatDate(project.created_at)}
                </time>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-3">
              <time
                dateTime={project.created_at}
                className="mr-2 hidden text-xs text-muted sm:block"
              >
                {formatDate(project.created_at)}
              </time>
              <Status status={project.status} />
              <ArrowUpRight
                size={16}
                className="hidden text-muted group-hover:text-accent sm:block"
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LoadingRows() {
  return (
    <div role="status" className="grid gap-3 p-5">
      <span className="sr-only">Loading research projects</span>
      {[0, 1, 2].map((index) => (
        <div key={index} className="skeleton h-10 rounded-lg bg-soft" />
      ))}
    </div>
  );
}

function ActivePreview({ id }: { id: string }) {
  const { entries, connection } = useAgentEvents(id);
  const event = entries.at(-1)?.event;
  if (connection === 'reconnecting') return 'Reconnecting…';
  if (connection === 'offline') return 'Activity stream disconnected';
  return event
    ? `${agents[event.agent].label}: ${event.activity}`
    : 'Initializing…';
}

function Preview({ project }: { project: RunSummary }) {
  const { data } = useQuery({
    queryKey: ['run', project.id],
    queryFn: () => researchApi.get(project.id),
    refetchInterval: isActive(project.status) ? 10000 : false,
  });
  if (!data) return null;
  return (
    <span className="my-1 block truncate text-xs text-muted">
      <span className="text-accent">
        {data.request.industry || data.request.market} · {data.request.depth}
      </span>{' '}
      —{' '}
      {isActive(data.status) ? (
        <ActivePreview id={project.id} />
      ) : (
        (data.report?.strategy.recommendation ??
        data.error ??
        data.request.objective)
      )}
    </span>
  );
}
export function QueryError({
  error,
  retry,
}: {
  error: Error;
  retry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm text-danger"
    >
      <p>{error.message}</p>
      <Button variant="outline" className="text-ink" onClick={() => retry()}>
        <RotateCw />
        Retry
      </Button>
    </div>
  );
}
