import { Activity } from 'lucide-react';
import { motion } from 'motion/react';
import { agents } from './agents';
import type { Agent, RunStatus } from './types';
import type { AgentEntry } from './use-agent-events';
import { isActive } from './api';
export function EventFeed({
  entries,
  select,
  runStatus,
}: {
  entries: AgentEntry[];
  select: (id: Agent) => void;
  runStatus: RunStatus;
}) {
  const events = entries
    .filter(({ event }) => !['waiting', 'skipped'].includes(event.status))
    .reverse();
  return (
    <div className="max-h-44 shrink-0 overflow-y-auto border-t border-line bg-nav px-4 py-3 max-sm:max-h-32">
      <h3 className="eyebrow mb-2 flex items-center gap-2">
        <Activity size={14} className="text-cyan" />
        Execution timeline
      </h3>
      {!events.length && (
        <p className="text-xs text-muted">
          {isActive(runStatus)
            ? 'Initializing the research team…'
            : 'No activity recorded.'}
        </p>
      )}
      <ol aria-live="polite">
        {events.map(({ id, event }, i) => {
          const { icon: Icon, label } = agents[event.agent];
          return (
            <motion.li
              key={id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <button
                className="flex w-full items-start gap-2 rounded-md py-1.5 text-left text-xs hover:bg-soft"
                onClick={() => select(event.agent)}
              >
                <span className="font-mono text-muted">
                  {String(events.length - i).padStart(2, '0')}
                </span>
                <Icon
                  size={15}
                  className="shrink-0"
                  style={{ color: `var(--${event.agent})` }}
                />
                <strong className="shrink-0 font-medium">{label}</strong>
                <span
                  className={
                    event.status === 'failed' ? 'text-danger' : 'text-muted'
                  }
                >
                  {event.activity}
                  {event.sources.length > 0 &&
                    ` · ${event.sources.length} sources`}
                </span>
              </button>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
