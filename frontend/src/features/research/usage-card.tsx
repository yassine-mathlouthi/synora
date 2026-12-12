'use client';

import { useQuery } from '@tanstack/react-query';
import { Wallet } from 'lucide-react';
import { researchApi } from './api';

const euros = new Intl.NumberFormat('en-IE', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 4,
  maximumFractionDigits: 6,
});

async function getEuroRate() {
  const response = await fetch(
    'https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR',
    { signal: AbortSignal.timeout(5000) },
  );
  if (!response.ok) throw new Error('Exchange rate unavailable');
  const rate = (await response.json()).rates?.EUR;
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0)
    throw new Error('Invalid exchange rate');
  return rate;
}

export function useWorkspaceUsage() {
  const usage = useQuery({
    queryKey: ['openai-usage'],
    queryFn: researchApi.usage,
    refetchInterval: 10_000,
  });
  const data = usage.data;
  const cost = data?.requests === 0 ? 0 : data?.estimated_cost_usd;
  const rate = useQuery({
    queryKey: ['usd-to-eur'],
    queryFn: getEuroRate,
    enabled: !!cost,
    staleTime: 3_600_000,
    refetchInterval: 3_600_000,
    retry: 1,
  });
  // ECB fallback, 11 Dec 2026: €1 = $1.0820.
  const euroCost = cost == null ? null : cost * (rate.data ?? 1 / 1.082);
  const unpriced = data ? data.requests - data.priced_requests : 0;
  return {
    usage,
    unpriced,
    spend: euroCost == null ? '—' : euros.format(euroCost),
    fallback: !!cost && rate.isError && !rate.data,
  };
}

export function UsageCard() {
  const { usage, spend, fallback, unpriced } = useWorkspaceUsage();
  const data = usage.data;
  return (
    <section className="card p-4" aria-label="OpenAI API usage">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold text-muted">
            Estimated OpenAI spend
          </h2>
          <p className="mt-1.5 text-xl font-semibold tabular-nums">
            {spend}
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
      {fallback && (
        <p className="text-xs leading-5 text-muted">
          Using the ECB rate from 11 Dec 2026.
        </p>
      )}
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
