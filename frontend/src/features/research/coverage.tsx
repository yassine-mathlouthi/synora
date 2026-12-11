import { useReducedMotion } from 'motion/react';
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import type { Finding, Specialist } from './types';
import { agents } from './agents';
export const tooltipStyle = {
  background: 'var(--panel)',
  border: '1px solid var(--line)',
  color: 'var(--ink)',
  borderRadius: 12,
  boxShadow: 'var(--shadow)',
  fontSize: 12,
};
const series = [
  ['Supported', 'var(--success)'],
  ['Conflicting', 'var(--danger)'],
  ['Unsupported', 'var(--warning)'],
  ['Other', 'var(--accent)'],
] as const;
export function EvidenceCoverage({
  sections,
}: {
  sections: { id: Specialist; findings: Finding[] }[];
}) {
  const reduced = useReducedMotion();
  const data = sections.map(({ id, findings }) => {
    const count = (verdict: string) =>
      findings.filter((f) => f.assessment?.verdict === verdict).length;
    return {
      agent: agents[id].label,
      Supported: count('supported'),
      Conflicting: count('conflicting'),
      Unsupported: count('unsupported'),
      Other: findings.filter((f) => !f.assessment).length,
    };
  });
  return (
    <section className="card p-5">
      <h2 className="section-title">Evidence by specialist</h2>
      <p className="mt-1 text-xs leading-5 text-muted">
        Findings grouped by verification outcome. Other includes estimates,
        assumptions and unassessed claims.
      </p>
      <div
        className="mt-4 min-w-0 text-xs"
        style={{ height: 110 + data.length * 46 }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            barSize={16}
            margin={{ right: 12, left: -8 }}
          >
            <CartesianGrid
              horizontal={false}
              stroke="var(--line)"
              strokeDasharray="3 5"
            />
            <XAxis
              type="number"
              allowDecimals={false}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              dataKey="agent"
              type="category"
              tick={{ fill: 'var(--ink)', fontSize: 11 }}
              width={105}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'var(--soft)' }}
              contentStyle={tooltipStyle}
            />
            <Legend iconType="circle" iconSize={8} />
            {series.map(([name, color]) => (
              <Bar
                key={name}
                dataKey={name}
                stackId="coverage"
                fill={color}
                isAnimationActive={!reduced}
                animationDuration={490}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
