import { ArrowRight, FileSearch } from 'lucide-react';
import Link from 'next/link';
import { cn, formatDate } from '@/lib/utils';
import type { RunStatus, RunSummary } from './types';

export function Status({ status }: { status: RunStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-xs font-semibold capitalize text-muted',
        status === 'running' || status === 'completed'
          ? 'bg-tint text-accent'
          : status === 'failed'
            ? 'text-danger'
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
  empty = 'No research projects yet.',
}: {
  projects: RunSummary[];
  empty?: string;
}) {
  if (!projects.length)
    return (
      <div className="flex min-h-36 flex-col items-center justify-center gap-2 px-5 py-6 text-center text-sm text-muted">
        <FileSearch size={24} />
        {empty}
      </div>
    );
  return (
    <ul className="divide-y divide-line">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            href={`/research/${project.id}`}
            className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-soft sm:px-5"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-soft text-accent sm:grid">
                <FileSearch size={16} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">
                  {project.title}
                </span>
                <time
                  dateTime={project.created_at}
                  className="text-xs text-muted"
                >
                  {formatDate(project.created_at)}
                </time>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-3">
              <Status status={project.status} />
              <ArrowRight size={15} className="hidden text-muted sm:block" />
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
        <div key={index} className="h-9 animate-pulse rounded-md bg-soft" />
      ))}
    </div>
  );
}
