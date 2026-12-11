import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { agents } from './agents';
import type { CardData } from './agent-card';
import type { RunDetail } from './types';
export function AgentDetails({
  data,
  run,
  onClose,
}: {
  data: CardData;
  run: RunDetail;
  onClose: () => void;
}) {
  const objective = data.entries.findLast(({ event }) => event.objective)?.event
    .objective;
  const tools = [
    ...new Set(
      data.entries.flatMap(({ event }) => (event.tool ? [event.tool] : [])),
    ),
  ];
  const sources = [
    ...new Map(
      data.entries
        .flatMap(({ event }) => event.sources)
        .map((source) => [source.id, source]),
    ).values(),
  ];
  const usage = data.entries.flatMap(({ event }) =>
    event.usage ? [event.usage] : [],
  );
  const durations = data.entries.flatMap(({ event }) =>
    event.duration_ms == null ? [] : [event.duration_ms],
  );
  const findings = run.report?.findings.filter((f) => f.agent === data.agent);
  const Icon = agents[data.agent].icon;
  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.24 }}
      className="absolute inset-y-0 right-0 z-20 w-full max-w-sm overflow-auto border-l border-line bg-panel p-5 shadow-xl"
      aria-label="Agent details"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="section-title flex items-center gap-2">
          <Icon size={19} style={{ color: `var(--${data.agent})` }} />
          {agents[data.agent].label}
        </h3>
        <Button
          variant="ghost"
          className="px-2"
          onClick={onClose}
          aria-label="Close agent details"
        >
          <X />
        </Button>
      </div>
      <p className="eyebrow mb-3">{data.status}</p>
      <p className="mb-4 rounded-lg bg-soft p-3 text-sm">
        {data.entries.at(-1)?.event.activity ?? 'Waiting for events'}
      </p>
      <p className="eyebrow mb-1">Objective</p>
      <p className="text-sm leading-6 text-muted">
        {objective ?? agents[data.agent].role}
      </p>
      <details className="mt-3 text-sm">
        <summary>Research input</summary>
        <p className="mt-2 text-muted">
          {run.request.market} · {run.request.question}
        </p>
        <p className="mt-1 text-muted">{run.request.objective}</p>
      </details>
      {!!findings?.length && (
        <details className="mt-3 text-sm">
          <summary>Key findings ({findings.length})</summary>
          {findings.map((f) => (
            <p className="mt-2 text-muted" key={f.id}>
              {f.title}
            </p>
          ))}
        </details>
      )}
      {data.entries.length === 0 && (
        <p className="mt-3 text-sm text-muted">
          No activity recorded for this agent yet.
        </p>
      )}
      {tools.length > 0 && (
        <p className="mt-3 text-xs text-muted">Tools: {tools.join(', ')}</p>
      )}
      {durations.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Recorded duration:{' '}
          {(durations.reduce((a, b) => a + b, 0) / 1000).toFixed(1)}s
        </p>
      )}
      {usage.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          Reported tokens:{' '}
          {usage.reduce((a, b) => a + b.input_tokens, 0).toLocaleString()} input
          / {usage.reduce((a, b) => a + b.output_tokens, 0).toLocaleString()}{' '}
          output
        </p>
      )}
      {sources.length > 0 && (
        <details className="mt-4 border-t border-line pt-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Collected sources ({sources.length})
          </summary>
          <ul className="mt-2 space-y-2">
            {sources.map((source) => (
              <li key={source.id}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-accent underline"
                >
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
      {data.entries.length > 0 && (
        <details open className="mt-4 border-t border-line pt-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Activity and retries
          </summary>
          <ol className="mt-2 space-y-2">
            {data.entries.map(({ id, event }) => (
              <li
                key={id}
                className={
                  event.status === 'failed'
                    ? 'text-xs text-danger'
                    : 'border-l-2 border-line pl-2 text-xs leading-5 text-muted'
                }
              >
                {event.attempt && <strong>Attempt {event.attempt}: </strong>}
                {event.activity}
              </li>
            ))}
          </ol>
        </details>
      )}
    </motion.aside>
  );
}
