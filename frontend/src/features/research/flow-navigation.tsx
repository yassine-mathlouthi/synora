import {
  BaseEdge,
  getBezierPath,
  useReactFlow,
  useStore,
  useUpdateNodeInternals,
  type EdgeProps,
} from '@xyflow/react';
import { useEffect } from 'react';
import { useReducedMotion } from 'motion/react';
import { allAgents } from './agents';
import type { Layout } from './agent-graph';
import type { Agent } from './types';

export function TransferEdge(props: EdgeProps) {
  const [path] = getBezierPath(props);
  const reduced = useReducedMotion();
  return (
    <>
      <BaseEdge id={props.id} path={path} style={props.style} />
      {!reduced && props.data?.active === true && (
        <g pointerEvents="none">
          <animateMotion path={path} dur="1.65s" repeatCount="indefinite" />
          <circle r={8} fill={props.style?.color} opacity={0.28} />
          <circle r={4} fill="var(--ink)" />
        </g>
      )}
    </>
  );
}

export function FlowNavigation({
  onLayout,
  layout,
  agent,
}: {
  onLayout: (value: Layout) => void;
  layout: Layout;
  agent: Agent | null;
}) {
  const width = useStore((s) => s.width);
  const height = useStore((s) => s.height);
  const { fitView, getNode, setViewport } = useReactFlow();
  const update = useUpdateNodeInternals();
  const reduced = useReducedMotion();
  useEffect(() => update(allAgents), [layout, update]);
  useEffect(() => {
    if (!width || !height) return;
    const next =
      width < 810
        ? 'portrait'
        : width >= 1240 && width / height > 1.83
          ? 'wide'
          : 'compact';
    if (next !== layout) {
      onLayout(next);
      return;
    }
    const timer = setTimeout(() => {
      const duration = reduced ? 0 : 260;
      const node = agent && getNode(agent);
      if (node && node.width && node.height) {
        // Center in the portion of the canvas left visible by the inspector.
        const available = width > 720 ? width - 344 : width;
        const zoom = Math.min(1.3, (available - 36) / node.width);
        void setViewport(
          {
            zoom,
            x: available / 2 - (node.position.x + node.width / 2) * zoom,
            y:
              (width <= 720
                ? Math.min(height / 3, window.innerHeight * 0.21)
                : height / 2) -
              (node.position.y + node.height / 2) * zoom,
          },
          { duration },
        );
      } else void fitView({ padding: 0.055, duration, maxZoom: 1.4 });
    }, 45);
    return () => clearTimeout(timer);
  }, [
    width,
    height,
    onLayout,
    layout,
    agent,
    fitView,
    setViewport,
    getNode,
    reduced,
  ]);
  return null;
}
