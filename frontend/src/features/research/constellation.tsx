import { memo } from 'react';
import { agents, allAgents } from './agents';

// Static paths and stars keep the decorative sky independent of run activity.
const waves = Array.from(
  { length: 30 },
  (_, i) =>
    `M-30 ${100 + i * 5} C140 ${35 + i * 9} 205 ${350 - i * 6} 420 ${217 + i * 2} S700 ${120 + i * 5} 840 ${214 - i} S1070 ${10 + i * 8} 1240 ${130 + i * 3}`,
);
const stars = Array.from({ length: 120 }, (_, i) => ({
  cx: (i * 391.3) % 1200,
  cy: (i * i * 37.7) % 340,
  r: i % 4 === 0 ? 1.1 : 0.65,
}));
export const Constellation = memo(function Constellation() {
  return (
    <div className="sky" aria-hidden>
      <svg
        className="wave"
        viewBox="0 0 1200 370"
        preserveAspectRatio="none"
        width="100%"
        height="100%"
      >
        <defs>
          <linearGradient id="wave">
            <stop stopColor="var(--planner)" />
            <stop offset=".37" stopColor="var(--accent)" stopOpacity="0" />
            <stop offset=".63" stopColor="var(--accent)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--cyan)" />
          </linearGradient>
        </defs>
        <g fill="var(--muted)">
          {stars.map((s, i) => (
            <circle key={i} {...s} />
          ))}
        </g>
        <g stroke="url(#wave)" fill="none">
          {waves.map((d, i) => (
            <path
              key={i}
              d={d}
              opacity={i % 9 === 0 ? 0.55 : 0.21}
              strokeWidth={i % 9 === 0 ? 1.25 : 0.65}
            />
          ))}
        </g>
      </svg>
      <div className="network">
        <svg viewBox="0 0 560 110" fill="none" stroke="var(--accent)">
          <path
            opacity=".36"
            d="M16 70 100 27 182 60 280 38 378 60 460 27 544 70 M100 27 280 38 460 27 M16 70 182 60 Q280 99 378 60 L544 70"
          />
          <ellipse
            cx="280"
            cy="44"
            rx="123"
            ry="31"
            transform="rotate(-7 280 44)"
            stroke="var(--cyan)"
            opacity=".22"
          />
          <ellipse
            cx="280"
            cy="43"
            rx="155"
            ry="41"
            opacity=".18"
            strokeDasharray="3 6"
          />
        </svg>
        <b className="halo" />
        <b className="signal-path">
          <i />
          <i />
        </b>
        <b className="signal-path signal-return">
          <i />
          <i />
        </b>
        {[0, 1, 2, 6, 3, 4, 5].map((n, i) => {
          const id = allAgents[n];
          const Icon = agents[id].icon;
          return (
            <span
              key={id}
              style={{
                left: `${[16, 100, 182, 280, 378, 460, 544][i] / 5.6}%`,
                top: `${[70, 27, 60, 38, 60, 27, 70][i]}px`,
                color: `var(--${id})`,
                animationDelay: `${-i * 1.7}s`,
              }}
            >
              {i === 3 ? <i className="logo" /> : <Icon size={15} />}
            </span>
          );
        })}
      </div>
    </div>
  );
});
