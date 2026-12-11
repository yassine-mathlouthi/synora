import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { agents } from './agents';
import type { Agent, RunStatus } from './types';
import type { AgentEntry } from './use-agent-events';
import { isActive } from './api';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function EventFeed({
  entries,
  select,
  runStatus,
}: {
  entries: AgentEntry[];
  select: (id: Agent) => void;
  runStatus: RunStatus;
}) {
  const [open, setOpen] = useState(true);
  const [issues, setIssues] = useState(false);
  const events = entries.filter(
    ({ event }) => !['waiting', 'skipped'].includes(event.status),
  );
  const visible = events
    .map((entry, i) => ({ ...entry, sequence: i + 1 }))
    .filter(
      ({ event }) =>
        !issues || event.status === 'failed' || (event.attempt ?? 0) > 1,
    )
    .reverse();
  return (
    <section
      className="shrink-0 border-t border-line bg-nav px-3 py-1.5"
      aria-label="Execution timeline"
    >
      <div className="flex items-center justify-between gap-1">
        <Button
          variant="ghost"
          aria-expanded={open}
          className="min-h-8 px-1.5 text-xs"
          onClick={() => setOpen(!open)}
        >
          <Activity className="text-cyan" />
          Execution timeline <span className="font-mono">{events.length}</span>
          {open ? <ChevronDown /> : <ChevronUp />}
        </Button>
        {open && (
          <Button
            variant="ghost"
            aria-pressed={issues}
            className="min-h-7 px-2 text-xs aria-pressed:bg-danger/10 aria-pressed:text-danger"
            onClick={() => setIssues(!issues)}
          >
            Errors & retries
          </Button>
        )}
      </div>
      {open && (
        <ol
          className="max-h-32 overflow-auto pb-1 max-sm:max-h-24"
          aria-live="polite"
        >
          {!visible.length && (
            <li className="p-2 text-xs text-muted">
              {issues
                ? 'No errors or retries recorded.'
                : isActive(runStatus)
                  ? 'Initializing the research team…'
                  : 'No activity recorded.'}
            </li>
          )}
          {visible.map(({ id, event, sequence }) => {
            const { icon: Icon, label } = agents[event.agent];
            return (
              <motion.li
                key={id}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
              >
                <button
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-soft"
                  onClick={() => select(event.agent)}
                >
                  <span className="font-mono text-xs leading-5 text-muted">
                    {String(sequence).padStart(2, '0')}
                  </span>
                  <Icon
                    size={16}
                    className="mt-0.5 shrink-0"
                    style={{ color: `var(--${event.agent})` }}
                  />
                  <span className="min-w-0 flex-1">
                    <strong className="mr-3 inline-block font-medium sm:min-w-32">
                      {label}
                    </strong>
                    <span
                      className={cn(
                        'text-muted',
                        event.status === 'failed' && 'text-danger',
                      )}
                    >
                      {event.attempt && `Attempt ${event.attempt} · `}
                      {event.activity}
                      {event.sources.length > 0 &&
                        ` · ${event.sources.length} sources`}
                    </span>
                  </span>
                  {event.duration_ms != null && (
                    <span className="font-mono text-xs text-muted">
                      {(event.duration_ms / 1000).toFixed(1)}s
                    </span>
                  )}
                </button>
              </motion.li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
