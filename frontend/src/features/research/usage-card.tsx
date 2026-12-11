'use client';

import { useQuery } from '@tanstack/react-query';
import { Wallet } from 'lucide-react';
import { researchApi } from './api';

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 4,
  maximumFractionDigits: 6,
});

export function UsageCard() {
  const usage = useQuery({
    queryKey: ['openai-usage'],
    queryFn: researchApi.usage,
    refetchInterval: 10_000,
  });
  const data = usage.data;
  const cost = data?.requests === 0 ? 0 : data?.estimated_cost_usd;
  const unpriced = data ? data.requests - data.priced_requests : 0;
  return (
    <section className="card p-4" aria-label="OpenAI API usage">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold text-muted">
            Estimated OpenAI spend
          </h2>
          <p className="mt-1.5 text-xl font-semibold tabular-nums">
            {cost == null ? '—' : dollars.format(cost)}
          </p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-tint text-accent">
          <Wallet size={16} />
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted">
        {usage.isError
          ? 'Usage estimate unavailable.'
          : data?.requests
            ? `${data.requests.toLocaleString()} measured ${data.requests === 1 ? 'call' : 'calls'} · ${(data.input_tokens + data.output_tokens).toLocaleString()} tokens`
            : data
              ? 'No usage recorded yet.'
              : 'Loading usage…'}
      </p>
      {unpriced > 0 && (
        <p className="text-xs leading-5 text-muted">
          Pricing unavailable for {unpriced.toLocaleString()}{' '}
          {unpriced === 1 ? 'call' : 'calls'}.
        </p>
      )}
      <p className="text-xs leading-5 text-muted">
        This workspace only, not your OpenAI balance.
      </p>
    </section>
  );
}
