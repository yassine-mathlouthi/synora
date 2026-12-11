import {
  BadgeCheck,
  ChartNoAxesCombined,
  Compass,
  Flag,
  Radar,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import type { Agent, Specialist } from './types';

export const agents = {
  planner: { label: 'Planner', role: 'Scopes and delegates', icon: Compass },
  market: {
    label: 'Market research',
    role: 'Demand and segments',
    icon: ChartNoAxesCombined,
  },
  competitor: {
    label: 'Competitor',
    role: 'Players and positioning',
    icon: Radar,
  },
  financial: {
    label: 'Financial',
    role: 'Costs and revenue drivers',
    icon: Wallet,
  },
  risk: { label: 'Risk', role: 'Exposure and mitigations', icon: ShieldAlert },
  verification: {
    label: 'Verification',
    role: 'Checks cited evidence',
    icon: BadgeCheck,
  },
  strategy: { label: 'Strategy', role: 'Recommends next steps', icon: Flag },
} satisfies Record<
  Agent,
  { label: string; role: string; icon: typeof Compass }
>;

export const allAgents = Object.keys(agents) as Agent[];
export const specialists: Specialist[] = [
  'market',
  'competitor',
  'financial',
  'risk',
];
