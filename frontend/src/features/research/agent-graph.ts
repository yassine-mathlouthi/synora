import type { Edge } from '@xyflow/react';
import type { AgentNode } from './agent-card';
import { agents, allAgents, specialists } from './agents';
import type { Agent, AgentStatus, RunStatus } from './types';
import type { AgentEntry } from './use-agent-events';

export type Layout = 'portrait' | 'compact' | 'wide';
const width = 268,
  height = 138;
const rowStep = height + 21;
const columnStep = width + 84;
function position(agent: Agent, layout: Layout) {
  const row = specialists.findIndex((id) => id === agent);
  const center = 1.5 * rowStep;
  if (layout === 'portrait') {
    const step = height + 51;
    if (row >= 0)
      return {
        x: (row % 2) * (width + 54),
        y: step * (1 + Math.floor(row / 2)),
      };
    return {
      x: (width + 54) / 2,
      y: step * (agent === 'planner' ? 0 : agent === 'verification' ? 3 : 4),
    };
  }
  if (row >= 0) return { x: columnStep, y: rowStep * row };
  if (agent === 'planner') return { x: 0, y: center };
  if (layout === 'compact')
    return {
      x: 2 * columnStep,
      y: center + (agent === 'verification' ? -106 : 106),
    };
  return { x: columnStep * (agent === 'verification' ? 2 : 3), y: center };
}
function statusFor(entries: AgentEntry[], runStatus: RunStatus): AgentStatus {
  const status = entries.at(-1)?.event.status ?? 'pending';
  if (['running', 'waiting', 'pending'].includes(status)) {
    if (runStatus === 'cancelled') return 'cancelled';
    if (runStatus === 'failed')
      return status === 'running' ? 'failed' : 'skipped';
  }
  return status;
}
export function sourcesFor(entries: AgentEntry[]) {
  return [
    ...new Map(
      entries
        .flatMap(({ event }) => event.sources)
        .map((source) => [source.id, source]),
    ).values(),
  ];
}
export function buildGraph(
  entries: AgentEntry[],
  runStatus: RunStatus,
  layout: Layout,
  live: boolean,
  selected: Agent | null,
) {
  const nodes: AgentNode[] = allAgents.map((agent) => {
    const own = entries.filter(({ event }) => event.agent === agent);
    const status = statusFor(own, runStatus);
    return {
      id: agent,
      type: 'agent',
      width,
      height,
      position: position(agent, layout),
      data: { agent, status, entries: own, layout, live },
      selected: agent === selected,
      ariaLabel: `${agents[agent].label}, ${status}`,
    };
  });
  const edges: Edge[] = nodes.flatMap(({ data }) => {
    const { agent, status, entries: own } = data;
    const dependencies =
      status === 'skipped'
        ? undefined
        : own.findLast(({ event }) => event.dependencies.length)?.event
            .dependencies;
    const planned: Agent[] =
      agent === 'planner'
        ? []
        : agent === 'verification'
          ? specialists
          : agent === 'strategy'
            ? ['verification']
            : ['planner'];
    const refining =
      status === 'running' &&
      own.some(({ event }) => event.activity === 'Refining evidence');
    const routes: Agent[] = refining
      ? ['verification']
      : (dependencies ?? planned);
    return routes.map((source) => {
      const ready =
        nodes.find((node) => node.id === source)?.data.status === 'completed';
      const active = live && ready && status === 'running' && !!dependencies;
      const highlighted = selected === source || selected === agent;
      const color = `var(--${agent})`;
      return {
        id: `${source}-${agent}`,
        source,
        target: agent,
        type: 'transfer',
        data: { active },
        className: active ? 'transfer' : undefined,
        style: {
          color,
          stroke: color,
          opacity:
            active || highlighted ? 1 : dependencies?.length ? 0.8 : 0.48,
          strokeDasharray: dependencies ? undefined : '5 6',
        },
        ariaLabel: `${agents[source].label} to ${agents[agent].label}`,
      };
    });
  });
  return { nodes, edges };
}
