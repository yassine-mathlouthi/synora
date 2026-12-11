export type RunStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';
export type Specialist = 'market' | 'competitor' | 'financial' | 'risk';
export type Agent = 'planner' | Specialist | 'verification' | 'strategy';
export type AgentStatus =
  | 'pending'
  | 'running'
  | 'waiting'
  | 'completed'
  | 'failed'
  | 'skipped'
  | 'cancelled';

export interface ResearchRequest {
  question: string;
  market: string;
  objective: string;
  depth: 'focused' | 'standard';
  industry?: string | null;
  context?: string | null;
}

export interface RunSummary {
  id: string;
  title: string;
  status: RunStatus;
  created_at: string;
}
export interface RunDetail extends RunSummary {
  request: ResearchRequest;
  report: Report | null;
  error: string | null;
}
export interface Source {
  id: string;
  title: string;
  url: string;
  publisher: string;
  retrieved_at: string;
  excerpt: string;
  reliability: string;
}
export interface Finding {
  id: string;
  agent: Specialist;
  title: string;
  detail: string;
  kind: 'fact' | 'estimate' | 'assumption';
  source_ids: string[];
  assessment: {
    verdict: 'supported' | 'unsupported' | 'conflicting';
    reason: string;
  } | null;
}
export interface Report {
  strategy: {
    recommendation: string;
    next_steps: string[];
    finding_ids: string[];
    caveats: string[];
  };
  findings: Finding[];
  sources: Source[];
  gaps: string[];
}
export interface OpenAIUsageSummary {
  requests: number;
  input_tokens: number;
  output_tokens: number;
  priced_requests: number;
  estimated_cost_usd: number | null;
}

export interface Usage {
  input_tokens: number;
  output_tokens: number;
}
export interface AgentEvent {
  agent: Agent;
  status: AgentStatus;
  activity: string;
  objective: string | null;
  dependencies: Agent[];
  duration_ms: number | null;
  attempt: number | null;
  usage: Usage | null;
  tool: string | null;
  sources: Source[];
}
