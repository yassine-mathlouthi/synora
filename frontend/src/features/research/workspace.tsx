'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Copy, Pencil, Square, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { cn, formatDate } from '@/lib/utils';
import { isActive, researchApi } from './api';
import { ResearchDashboard } from './dashboard';
import { LoadingRows, Status, QueryError } from './project-list';
import { FinancialScenario } from './scenario';
import type { RunDetail } from './types';
import { useAgentEvents } from './use-agent-events';
import { Workflow } from './workflow';

export function Workspace({ id }: { id: string }) {
  const run = useQuery({
    queryKey: ['run', id],
    queryFn: () => researchApi.get(id),
    refetchInterval: (query) =>
      query.state.data && isActive(query.state.data.status) ? 10_000 : false,
  });
  if (run.isPending)
    return (
      <div className="card">
        <LoadingRows />
      </div>
    );
  if (run.error)
    return (
      <div className="card p-5 text-sm">
        <Link href="/history" className="text-accent underline">
          Back to history
        </Link>
        <QueryError error={run.error} retry={run.refetch} />
      </div>
    );
  return <LoadedWorkspace key={id} run={run.data} />;
}

function LoadedWorkspace({ run }: { run: RunDetail }) {
  const { entries, connection, reconnect } = useAgentEvents(run.id);
  const query = useQueryClient();
  const router = useRouter();
  const [view, setView] = useState<'report' | 'workflow' | null>(null);
  const confirmDelete = useRef<HTMLDialogElement>(null);
  const [renaming, setRenaming] = useState(false);
  const currentView = view ?? (run.report ? 'report' : 'workflow');
  const actions = useMutation({
    mutationFn: async (
      action:
        | { kind: 'rename'; title: string }
        | { kind: 'cancel' | 'rerun' | 'delete' },
    ) => {
      if (action.kind === 'rename')
        await researchApi.rename(run.id, action.title);
      if (action.kind === 'cancel') await researchApi.cancel(run.id);
      if (action.kind === 'delete') await researchApi.remove(run.id);
      if (action.kind === 'rerun') return researchApi.rerun(run.id);
    },
    onSuccess: (result, action) => {
      void query.invalidateQueries({ queryKey: ['research'] });
      if (action.kind === 'delete') router.push('/history');
      else if (result) router.push(`/research/${result.id}`);
      else void query.invalidateQueries({ queryKey: ['run', run.id] });
      if (action.kind === 'rename') setRenaming(false);
    },
  });
  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = String(
      new FormData(event.currentTarget).get('title') ?? '',
    ).trim();
    if (title) actions.mutate({ kind: 'rename', title });
  }
  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2.5">
            <Link
              href="/history"
              className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-accent"
            >
              <ArrowLeft size={15} /> Research history
            </Link>

            <Status status={run.status} />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight break-words">
            {run.title}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {run.request.market} · {formatDate(run.created_at)}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={actions.isPending}
            aria-expanded={renaming}
            onClick={() => setRenaming(!renaming)}
          >
            <Pencil /> Rename
          </Button>
          {isActive(run.status) ? (
            <Button
              variant="outline"
              disabled={actions.isPending}
              onClick={() => actions.mutate({ kind: 'cancel' })}
            >
              <Square /> Cancel run
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                disabled={actions.isPending}
                onClick={() => actions.mutate({ kind: 'rerun' })}
              >
                <Copy /> Rerun
              </Button>
              <Button
                variant="ghost"
                disabled={actions.isPending}
                onClick={() => confirmDelete.current?.showModal()}
                data-tip="Delete run"
                aria-label="Delete run"
              >
                <Trash2 />
              </Button>
            </>
          )}
        </div>
      </header>
      <dialog
        ref={confirmDelete}
        aria-labelledby="delete-title"
        className="card m-auto w-[min(92vw,400px)] p-5 text-ink backdrop:bg-black/60"
      >
        <h2 id="delete-title" className="section-title">
          Delete this investigation?
        </h2>
        <p className="mt-2 text-sm text-muted">
          This permanently removes “{run.title}” and its execution history.
        </p>
        <form method="dialog" className="mt-5 flex justify-end gap-2">
          <Button variant="outline" type="submit">
            Keep research
          </Button>
          <Button
            type="submit"
            variant="ghost"
            className="bg-danger/10 text-danger hover:bg-danger/20 hover:text-danger"
            onClick={() => actions.mutate({ kind: 'delete' })}
          >
            Delete permanently
          </Button>
        </form>
      </dialog>
      {renaming && (
        <form
          onSubmit={rename}
          className="card flex max-w-2xl flex-wrap items-end gap-2 p-3"
        >
          <div className="min-w-44 flex-1">
            <label className="field-label" htmlFor="title">
              Project name
            </label>
            <input
              name="title"
              id="title"
              defaultValue={run.title}
              required
              maxLength={120}
              className="field"
            />
          </div>
          <Button type="submit" disabled={actions.isPending}>
            Save name
          </Button>
          <Button variant="ghost" onClick={() => setRenaming(false)}>
            Cancel
          </Button>
        </form>
      )}
      {(run.error || actions.error) && (
        <div
          role="alert"
          className="card flex flex-wrap gap-x-3 border-danger/30 bg-danger/5 px-4 py-2.5 text-sm"
        >
          <strong className="text-danger">
            {actions.error?.message ?? run.error}
          </strong>
          {run.error && (
            <p className="text-muted">
              {/ollama/i.test(run.error)
                ? 'This run used Ollama. Check the current provider in settings, then rerun the saved brief.'
                : 'Review the execution timeline before retrying this brief.'}{' '}
              <Link href="/settings" className="text-accent underline">
                System status
              </Link>
            </p>
          )}
        </div>
      )}
      {run.report && entries.some(({ event }) => event.status === 'failed') && (
        <p className="card border-warning/30 p-4 text-sm text-warning">
          Partial results · An agent reported a failure. Review the timeline and
          evidence gaps.
        </p>
      )}
      <div
        className="flex flex-wrap gap-2 border-b border-line pb-2"
        aria-label="Workspace views"
      >
        {(['report', 'workflow'] as const).map((item) => (
          <Button
            key={item}
            variant="ghost"
            aria-pressed={currentView === item}
            className={cn(currentView === item && 'bg-tint text-accent')}
            onClick={() => setView(item)}
          >
            {item === 'report' ? 'Overview' : 'Agent workflow'}
          </Button>
        ))}
      </div>
      {currentView === 'workflow' ? (
        <Workflow
          run={run}
          entries={entries}
          runStatus={run.status}
          connection={connection}
          reconnect={reconnect}
        />
      ) : run.report ? (
        <ResearchDashboard
          report={run.report}
          financialScenario={
            (run.report.findings.some(
              (finding) => finding.agent === 'financial',
            ) ||
              entries.some(
                ({ event }) =>
                  event.agent === 'financial' && event.status !== 'skipped',
              )) && <FinancialScenario />
          }
        />
      ) : (
        <div className="card space-y-2 p-5">
          <h2 className="section-title">Research brief</h2>
          <p className="text-sm leading-6 text-muted">{run.request.question}</p>
          <p className="text-sm text-muted">
            {isActive(run.status)
              ? 'The report will appear when the investigation finishes.'
              : 'No report was generated for this run.'}
          </p>
        </div>
      )}
    </div>
  );
}
