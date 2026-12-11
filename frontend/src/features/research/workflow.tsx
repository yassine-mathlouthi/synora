'use client';

import {
  Background,
  Controls,
  useReactFlow,
  useUpdateNodeInternals,
  useStore,
  MiniMap,
  ReactFlow,
  type Edge,
} from '@xyflow/react';
import { Maximize2, Minimize2, Network } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useTheme } from 'next-themes';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { agents, allAgents, specialists } from './agents';
import type { Agent, AgentStatus, RunStatus } from './types';
import type { AgentEntry } from './use-agent-events';
import '@xyflow/react/dist/style.css';
import './workflow.css';
import { AgentCard, type AgentNode } from './agent-card';
import { AgentDetails } from './agent-details';
import { EventFeed } from './event-feed';
import type { RunDetail } from './types';
import { AnimatePresence } from 'motion/react';

const fullLayout = {
  planner: 0,
  market: 1,
  competitor: 1,
  financial: 1,
  risk: 1,
  verification: 2,
  strategy: 3,
};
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

export function Workflow({
  entries,
  run,
  runStatus,
  connection,
  reconnect,
}: {
  entries: AgentEntry[];
  run: RunDetail;
  runStatus: RunStatus;
  connection: string;
  reconnect: () => void;
}) {
  const [agent, selectAgent] = useState<Agent | null>(null);
  const [expanded, setExpanded] = useState(false);
  const reducedMotion = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const [vertical, setVertical] = useState(false);
  const live =
    connection === 'live' &&
    (runStatus === 'running' || runStatus === 'queued');
  const { nodes, edges } = useMemo(() => {
    const nodes: AgentNode[] = allAgents.map((key) => {
      const own = entries.filter(({ event }) => event.agent === key);
      const row = specialists.findIndex((value) => value === key);
      return {
        id: key,
        type: 'agent',
        width: 228,
        height: 128,
        position: vertical
          ? {
              x: row === -1 ? 136 : (row % 2) * 272,
              y:
                row === -1
                  ? [0, 0, 555, 740][fullLayout[key]]
                  : 185 + Math.floor(row / 2) * 185,
            }
          : { x: fullLayout[key] * 314, y: row === -1 ? 234 : row * 156 },
        data: {
          vertical,
          live,
          agent: key,
          status: statusFor(own, runStatus),
          entries: own,
        },
        selected: key === agent,
        ariaLabel: `${agents[key].label}, ${statusFor(own, runStatus)}`,
      };
    });
    const edges: Edge[] = nodes.flatMap((node) => {
      const skipped = node.data.status === 'skipped';
      const dependencies = skipped
        ? undefined
        : node.data.entries.findLast(({ event }) => event.dependencies.length)
            ?.event.dependencies;
      const planned: Agent[] =
        node.id === 'planner'
          ? []
          : node.id === 'verification'
            ? specialists
            : node.id === 'strategy'
              ? ['verification']
              : ['planner'];
      const followUp =
        node.data.status === 'running' &&
        node.data.entries.some(
          ({ event }) => event.activity === 'Refining evidence',
        );
      const active = live && node.data.status === 'running' && !!dependencies;
      const tone = `var(--${node.id})`;
      const routes: Agent[] = followUp
        ? ['verification']
        : (dependencies ?? planned);
      return routes.map((source) => ({
        id: `${source}-${node.id}`,
        source,
        target: node.id,
        type: 'default',
        animated: active && !reducedMotion,
        style: {
          color: tone,
          stroke: dependencies ? tone : 'var(--muted)',
          opacity: active ? 1 : dependencies ? 0.68 : 0.32,
          strokeDasharray: dependencies ? undefined : '5 6',
        },
        ariaLabel: `${agents[source].label} to ${agents[node.data.agent].label}`,
      }));
    });
    return { nodes, edges };
  }, [agent, entries, reducedMotion, runStatus, vertical, live]);
  const selected = nodes.find((node) => node.id === agent)?.data;
  useEffect(() => {
    if (!expanded && !agent) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (agent) selectAgent(null);
        else setExpanded(false);
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [expanded, agent]);
  return (
    <section
      className={cn(
        'card overflow-hidden',
        !expanded && 'relative',
        expanded &&
          'expanded-flow fixed inset-0 z-50 flex flex-col rounded-none',
      )}
      aria-label="Agent workflow"
    >
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Network size={18} className="text-accent" />
          <div>
            <h2 className="section-title">Agent workflow</h2>
            <p className="text-xs text-muted" aria-live="polite">
              {connection === 'offline' ? (
                <button className="text-danger underline" onClick={reconnect}>
                  Stream disconnected · Retry
                </button>
              ) : connection === 'finished' ? (
                'Execution history'
              ) : connection === 'live' ? (
                'Receiving execution events'
              ) : connection === 'reconnecting' ? (
                'Reconnecting to event stream…'
              ) : (
                'Connecting to event stream…'
              )}
              {' · Dashed lines show planned routes'}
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
      <div className="workflow-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          colorMode={resolvedTheme === 'dark' ? 'dark' : 'light'}
          fitView
          minZoom={0.2}
          fitViewOptions={{ padding: 0.08 }}
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_, node) => selectAgent(node.data.agent)}
        >
          <AutoFit onLayout={setVertical} vertical={vertical} />
          <Background
            gap={19}
            size={1}
            color="var(--muted)"
            className="opacity-30"
          />
          <Controls showInteractive={false} />
          {!vertical && (
            <MiniMap
              pannable
              zoomable

              style={{ width: 116, height: 75 }}
              nodeColor={(n) => `var(--${n.id})`}
              nodeStrokeColor="var(--muted)"
              nodeStrokeWidth={2}
            />
          )}
        </ReactFlow>
      </div>
      <AnimatePresence>
        {selected && (
          <AgentDetails
            key={agent}
            data={selected}
            run={run}
            onClose={() => selectAgent(null)}
          />
        )}
      </AnimatePresence>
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
      <EventFeed entries={entries} select={selectAgent} runStatus={runStatus} />
    </section>
  );
}

function AutoFit({
  onLayout,
  vertical,
}: {
  onLayout: (v: boolean) => void;
  vertical: boolean;
}) {
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const { fitView } = useReactFlow();
  const update = useUpdateNodeInternals();
  useEffect(() => update(allAgents), [update, vertical]);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!width || !height) return;
    onLayout(width < 700);
    const timer = setTimeout(
      () => void fitView({ padding: 0.08, duration: reduced ? 0 : 220 }),
      100,
    );
    return () => clearTimeout(timer);
  }, [width, height, onLayout, vertical, fitView, reduced]);
  return null;
}
