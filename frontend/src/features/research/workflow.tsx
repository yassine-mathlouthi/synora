'use client';

import { Background, Controls, MiniMap, ReactFlow } from '@xyflow/react';
import { Maximize2, Minimize2, Network } from 'lucide-react';
import { FlowNavigation, TransferEdge } from './flow-navigation';
import { buildGraph, sourcesFor, type Layout } from './agent-graph';
import { useTheme } from 'next-themes';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { agents, allAgents } from './agents';
import type { Agent, RunStatus } from './types';
import type { AgentEntry } from './use-agent-events';
import '@xyflow/react/dist/style.css';
import './workflow.css';
import { AgentCard } from './agent-card';
import { AgentDetails } from './agent-details';
import { EventFeed } from './event-feed';
import type { RunDetail } from './types';
import { AnimatePresence } from 'motion/react';

const nodeTypes = { agent: AgentCard };
const edgeTypes = { transfer: TransferEdge };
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
  const canvas = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!agent || !element || expanded) return;
    element.scrollIntoView({
      block: element.clientWidth <= 720 ? 'start' : 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }, [agent, expanded]);

  const { resolvedTheme } = useTheme();
  const [layout, setLayout] = useState<Layout>('compact');
  const live =
    connection === 'live' &&
    (runStatus === 'running' || runStatus === 'queued');
  const { nodes, edges } = useMemo(
    () => buildGraph(entries, runStatus, layout, live, agent),
    [entries, runStatus, layout, live, agent],
  );
  const completed = nodes.filter((n) => n.data.status === 'completed').length;
  const assigned = nodes.filter(
    (n) => n.data.status !== 'skipped' && n.data.entries.length,
  ).length;
  const sources = sourcesFor(entries).length;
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
        'flow-shell card overflow-hidden',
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
            </p>
          </div>
        </div>
        <div className="ml-auto hidden items-center gap-4 font-mono text-xs text-muted sm:flex">
          {assigned > 0 && (
            <span title="Agents with recorded assignments or activity">
              <b className="text-success">
                {completed}/{assigned}
              </b>{' '}
              completed
            </span>
          )}
          <span>
            <b className="text-cyan">{sources}</b> sources
          </span>
        </div>
        <Button
          variant="outline"
          className="px-2.5"
          data-tip={expanded ? 'Exit fullscreen · Esc' : 'Fullscreen'}
          onClick={() => setExpanded(!expanded)}
          aria-label={
            expanded ? 'Exit fullscreen workflow' : 'Fullscreen workflow'
          }
        >
          {expanded ? <Minimize2 /> : <Maximize2 />}
        </Button>
      </header>
      <div ref={canvas} className="workflow-canvas">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onPaneClick={() => selectAgent(null)}
          zoomOnScroll={expanded}
          zoomActivationKeyCode="Control"
          onNodeDoubleClick={(_, node) => selectAgent(node.data.agent)}
          zoomOnDoubleClick={false}
          colorMode={resolvedTheme === 'dark' ? 'dark' : 'light'}
          fitView
          minZoom={0.2}
          fitViewOptions={{ padding: 0.055 }}
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_, node) => selectAgent(node.data.agent)}
        >
          <FlowNavigation onLayout={setLayout} layout={layout} agent={agent} />
          <Background
            gap={19}
            size={1}
            color="var(--muted)"
            className="opacity-30"
          />
          <Controls
            showInteractive={false}
            onFitView={() => selectAgent(null)}
          />
          <div className="pointer-events-none absolute top-4 left-4 z-10 hidden items-center gap-2 rounded-lg bg-panel/80 px-2 py-1 text-xs text-muted lg:flex">
            <span className="w-6 border-t-2 border-dashed border-accent" />
            Planned route
          </div>
          {layout !== 'portrait' && (
            <MiniMap
              pannable
              zoomable

              style={{ width: 122, height: 78 }}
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
        className="flex flex-wrap items-center gap-1 border-t border-line px-3 py-2"
        aria-label="Inspect agents"
      >
        <span className="eyebrow mr-2">Focus</span>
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
            <span
              className="size-1.5 rounded-full"
              style={{ background: `var(--${id})` }}
            />
            {agents[id].label}
          </Button>
        ))}
      </div>
      <EventFeed entries={entries} select={selectAgent} runStatus={runStatus} />
    </section>
  );
}
