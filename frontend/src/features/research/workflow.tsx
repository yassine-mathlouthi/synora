'use client';

import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { Maximize2, Minimize2, Network, X } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from 'next-themes';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { agents, allAgents, specialists } from './agents';
import type { Agent, AgentStatus, RunStatus } from './types';
import type { AgentEntry } from './use-agent-events';
import '@xyflow/react/dist/style.css';

interface CardData extends Record<string, unknown> {
  agent: Agent;
  status: AgentStatus;
  entries: AgentEntry[];
}
type AgentNode = Node<CardData, 'agent'>;

const fullLayout = {
  planner: 0,
  market: 1,
  competitor: 1,
  financial: 1,
  risk: 1,
  verification: 2,
  strategy: 3,
};
const statusColor = {
  running: 'border-accent text-accent',
  completed: 'border-line text-accent',
  failed: 'border-danger text-danger',
  pending: 'border-line text-muted',
  waiting: 'border-line text-muted',
  skipped: 'border-line text-muted',
  cancelled: 'border-line text-muted',
};

function AgentCard({ data, selected }: NodeProps<AgentNode>) {
  const { label, role, icon: Icon } = agents[data.agent];
  const activity = data.entries.at(-1)?.event;
  return (
    <div
      className={cn(
        'w-[200px] rounded-xl border bg-panel p-3 shadow-sm',
        statusColor[data.status],
        selected && 'ring-2 ring-accent',
        data.status === 'skipped' && 'opacity-65',
      )}
    >
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-lg',
            data.status === 'running' ? 'bg-tint' : 'bg-soft',
          )}
        >
          <Icon size={17} />
        </span>
        <div>
          <p className="text-sm font-bold text-ink">{label}</p>
          <p className="text-[11px] text-muted">{role}</p>
        </div>
      </div>
      <p className="mt-2 flex justify-between gap-2 border-t border-line pt-2 text-[10px] font-bold tracking-wide uppercase">
        <span className={cn(data.status === 'running' && 'animate-pulse')}>
          {data.status}
        </span>
        {activity?.duration_ms != null && (
          <span>{(activity.duration_ms / 1000).toFixed(1)}s</span>
        )}
      </p>
      {activity && (
        <p className="mt-1 truncate text-[11px] text-muted">
          {activity.activity}
        </p>
      )}
      <Handle type="source" position={Position.Right} isConnectable={false} />
    </div>
  );
}

const nodeTypes = { agent: AgentCard };

function statusFor(entries: AgentEntry[], runStatus: RunStatus): AgentStatus {
  const status = entries.at(-1)?.event.status ?? 'pending';
  if (status === 'running' || status === 'waiting' || status === 'pending') {
    if (runStatus === 'cancelled') return 'cancelled';
    if (runStatus === 'failed')
      return status === 'running' ? 'failed' : 'skipped';
  }
  return status;
}

function AgentDetails({
  data,
  onClose,
}: {
  data: CardData;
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
  return (
    <aside
      className="border-t border-line bg-panel p-4 lg:max-h-[530px] lg:overflow-auto lg:border-t-0 lg:border-l"
      aria-label="Agent details"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="section-title">{agents[data.agent].label}</h3>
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
      <p className="text-sm leading-6 text-muted">
        {objective ?? agents[data.agent].role}
      </p>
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
                className="border-l-2 border-line pl-2 text-xs leading-5 text-muted"
              >
                {event.attempt && <strong>Attempt {event.attempt}: </strong>}
                {event.activity}
              </li>
            ))}
          </ol>
        </details>
      )}
    </aside>
  );
}

export function Workflow({
  entries,
  runStatus,
  connection,
}: {
  entries: AgentEntry[];
  runStatus: RunStatus;
  connection: string;
}) {
  const [agent, selectAgent] = useState<Agent | null>(null);
  const [expanded, setExpanded] = useState(false);
  const reducedMotion = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const { nodes, edges } = useMemo(() => {
    const nodes: AgentNode[] = allAgents.map((key) => {
      const own = entries.filter(({ event }) => event.agent === key);
      const row = specialists.findIndex((value) => value === key);
      return {
        id: key,
        type: 'agent',
        position: { x: fullLayout[key] * 245, y: row === -1 ? 198 : row * 128 },
        data: { agent: key, status: statusFor(own, runStatus), entries: own },
        selected: key === agent,
        ariaLabel: `${agents[key].label}, ${statusFor(own, runStatus)}`,
      };
    });
    const edges: Edge[] = nodes.flatMap((node) => {
      if (node.data.status === 'skipped') return [];
      const dependencies = new Set(
        node.data.entries.flatMap(({ event }) => event.dependencies),
      );
      return [...dependencies].map((source) => ({
        id: `${source}-${node.id}`,
        source,
        target: node.id,
        type: 'smoothstep',
        animated: node.data.status === 'running' && !reducedMotion,
        style: {
          stroke:
            node.data.status === 'running' ? 'var(--accent)' : 'var(--muted)',
        },
        ariaLabel: `${agents[source].label} delegates to ${agents[node.data.agent].label}`,
      }));
    });
    return { nodes, edges };
  }, [agent, entries, reducedMotion, runStatus]);
  const selected = nodes.find((node) => node.id === agent)?.data;
  useEffect(() => {
    if (!expanded) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [expanded]);
  return (
    <section
      className={cn(
        'card overflow-hidden',
        expanded && 'fixed inset-2 z-50 flex flex-col sm:inset-5',
      )}
      aria-label="Agent workflow"
    >
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Network size={18} className="text-accent" />
          <div>
            <h2 className="section-title">Agent workflow</h2>
            <p className="text-xs text-muted" aria-live="polite">
              {connection === 'finished'
                ? 'Execution history'
                : connection === 'live'
                  ? 'Receiving execution events'
                  : connection === 'reconnecting'
                    ? 'Reconnecting to event stream…'
                    : 'Connecting to event stream…'}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          className="px-2.5"
          onClick={() => setExpanded(!expanded)}
          aria-label={
            expanded ? 'Exit fullscreen workflow' : 'Fullscreen workflow'
          }
        >
          {expanded ? <Minimize2 /> : <Maximize2 />}
        </Button>
      </header>
      <div
        className={cn(
          'min-h-0',
          selected && 'lg:grid lg:grid-cols-[minmax(0,1fr)_260px]',
          expanded && 'flex-1 overflow-auto',
        )}
      >
        <div
          className={cn(
            'workflow-canvas h-[420px] bg-surface sm:h-[485px]',
            expanded && 'sm:h-full',
          )}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            colorMode={resolvedTheme === 'dark' ? 'dark' : 'light'}
            fitView
            minZoom={0.2}
            fitViewOptions={{ padding: 0.13 }}
            nodesDraggable={false}
            nodesConnectable={false}
            onNodeClick={(_, node) => selectAgent(node.data.agent)}
          >
            <Background gap={16} size={1.2} color="var(--line)" />
            <Controls showInteractive={false} />
            <MiniMap
              pannable
              zoomable
              className="hidden sm:block"
              nodeColor="var(--soft)"
              nodeStrokeColor="var(--muted)"
              nodeStrokeWidth={2}
            />
          </ReactFlow>
        </div>
        {selected && (
          <AgentDetails data={selected} onClose={() => selectAgent(null)} />
        )}
      </div>
      <div
        className="flex flex-wrap gap-1.5 border-t border-line px-3 py-2"
        aria-label="Inspect agents"
      >
        {allAgents.map((id) => (
          <Button
            key={id}
            variant="ghost"
            aria-pressed={agent === id}
            className={cn(
              'min-h-7 px-2 text-xs',
              agent === id && 'bg-tint text-accent',
            )}
            onClick={() => selectAgent(agent === id ? null : id)}
          >
            {agents[id].label}
          </Button>
        ))}
      </div>
    </section>
  );
}
