import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { CheckCircle2, CircleAlert, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { agents } from './agents';
import type { Agent, AgentStatus } from './types';
import type { AgentEntry } from './use-agent-events';
export interface CardData extends Record<string, unknown> {
  agent: Agent;
  status: AgentStatus;
  entries: AgentEntry[];
  vertical: boolean;
  live: boolean;
}
export type AgentNode = Node<CardData, 'agent'>;
function ObservedTime() {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = setInterval(
      () => set(Math.floor((performance.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <span title="Observed since connecting to this agent">
      {seconds}s observed
    </span>
  );
}
export function AgentCard({ data, selected }: NodeProps<AgentNode>) {
  const { agent, status, entries, vertical, live } = data;
  const { label, role, icon: Icon } = agents[agent];
  const latest = entries.at(-1)?.event;
  return (
    <div
      className="agent-card"
      data-status={status}
      data-live={live && status === 'running'}
      aria-selected={selected}
      style={{ '--agent': `var(--${agent})` } as React.CSSProperties}
    >
      {agent !== 'planner' && (
        <Handle
          type="target"
          position={
            !vertical
              ? Position.Left
              : agent === 'financial'
                ? Position.Right
                : agent === 'risk'
                  ? Position.Left
                  : Position.Top
          }
        />
      )}
      <div className="flex items-center gap-2.5">
        <span className="agent-icon">
          <Icon size={19} />
        </span>
        <div>
          <p className="text-sm font-semibold">{label}</p>
          <p className="text-[11px] text-muted">{role}</p>
        </div>
        <ChevronRight className="ml-auto text-muted" size={13} />
      </div>
      <p className="my-3 truncate text-xs text-muted" title={latest?.activity}>
        {latest?.activity ??
          (status === 'pending'
            ? 'Awaiting assignment'
            : 'No activity recorded')}
      </p>
      <div className="flex justify-between border-t border-line pt-2 font-mono text-[10px] text-muted">
        <span className="agent-state flex items-center gap-1.5 uppercase">
          {status === 'completed' ? (
            <CheckCircle2 size={13} />
          ) : status === 'failed' ? (
            <CircleAlert size={13} />
          ) : (
            <i className="size-1.5 rounded-full bg-current" />
          )}
          {status}
        </span>
        {latest?.duration_ms != null ? (
          <span>{(latest.duration_ms / 1000).toFixed(1)}s</span>
        ) : live && status === 'running' ? (
          <ObservedTime />
        ) : null}
      </div>
      {agent !== 'strategy' && (
        <Handle
          type="source"
          position={
            !vertical
              ? Position.Right
              : agent === 'market'
                ? Position.Right
                : agent === 'competitor'
                  ? Position.Left
                  : Position.Bottom
          }
        />
      )}
    </div>
  );
}
