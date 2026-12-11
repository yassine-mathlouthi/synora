import { spring } from '@/lib/motion';
import { motion } from 'motion/react';
import { X, Clock3, BookOpen, Coins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { sourcesFor } from './agent-graph';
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
  const sources = sourcesFor(data.entries);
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
      initial={{ x: 38, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 22, opacity: 0 }}
      transition={spring.panel}
      className="inspector absolute inset-y-0 right-0 z-20 w-[344px] overflow-auto border-l border-line bg-panel px-5 pb-5 shadow-xl"
      aria-label="Agent details"
    >
      <div className="sticky top-0 flex items-center justify-between gap-2 bg-panel py-3">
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
      <p
        className="eyebrow mb-3"
        style={{
          color:
            data.status === 'failed' ? 'var(--danger)' : `var(--${data.agent})`,
        }}
      >
        {data.status}
      </p>
      <p className="mb-4 rounded-lg bg-soft p-3 text-sm">
        {data.entries.at(-1)?.event.activity ??
          (data.status === 'skipped'
            ? 'Not dispatched'
            : 'No activity recorded')}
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
      <dl className="mt-4 grid gap-2 rounded-xl border border-line p-3 text-xs text-muted">
        {[
          {
            label: 'Recorded time',
            icon: Clock3,
            value: durations.length
              ? (durations.reduce((a, b) => a + b, 0) / 1000).toFixed(1) + 's'
              : '—',
          },
          { label: 'Sources', icon: BookOpen, value: sources.length },
          {
            label: 'Tokens in / out',
            icon: Coins,
            value: usage.length
              ? `${usage.reduce((a, b) => a + b.input_tokens, 0).toLocaleString()} / ${usage.reduce((a, b) => a + b.output_tokens, 0).toLocaleString()}`
              : '—',
          },
        ].map(({ icon: Metric, label, value }) => (
          <div className="flex items-center justify-between" key={label}>
            <dt className="flex items-center gap-2">
              <Metric size={14} />
              {label}
            </dt>
            <dd className="font-mono text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      {tools.length > 0 && (
        <p className="mt-3 text-xs text-muted">Tools · {tools.join(', ')}</p>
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
