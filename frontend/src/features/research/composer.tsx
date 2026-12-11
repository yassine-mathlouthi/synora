'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowUpRight,
  ChartSpline,
  Radar,
  Lightbulb,
  LoaderCircle,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import { Constellation } from './constellation';
import { usePreference } from './preferences';
import './hero.css';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { researchApi } from '@/features/research/api';
import type { ResearchRequest } from '@/features/research/types';

const examples = [
  {
    title: 'Market entry',
    question:
      'Is there a viable market for shared cargo bikes in mid-sized French cities?',
    market: 'France',
    objective: 'Evaluate demand, local operators and barriers to adoption',
  },
  {
    title: 'Competitive positioning',
    question:
      'How do major home battery providers position their products for Australian households?',
    market: 'Australia',
    objective: 'Identify competitors and differentiation opportunities',
  },
  {
    title: 'Business feasibility',
    question:
      'What should a subscription-based meal planning service validate before entering the UK market?',
    market: 'United Kingdom',
    objective: 'Identify costs, risks and the highest-priority assumptions',
  },
];

export function Composer({ full = false }: { full?: boolean }) {
  const [preferred] = usePreference('depth', 'focused');
  const [depth, setDepth] = useState<string>();
  const [expanded, expand] = useState(full);
  const [brief, setBrief] = useState({
    question: '',
    market: '',
    objective: '',
  });
  const router = useRouter();
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: researchApi.create,
    onSuccess: (run) => {
      void queryClient.invalidateQueries({ queryKey: ['research'] });
      queryClient.setQueryData(['run', run.id], run);
      router.push(`/research/${run.id}`);
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    const request: ResearchRequest = {
      question: value('question'),
      market: value('market'),
      objective: value('objective'),
      industry: value('industry') || null,
      context: value('context') || null,
      depth: value('depth') === 'standard' ? 'standard' : 'focused',
    };
    create.mutate(request);
  }
  return (
    <section className="hero">
      <Constellation />
      <h1 className="text-[clamp(1.8rem,3.5vw,3.15rem)] font-semibold leading-tight tracking-[-.055em]">
        {full ? (
          'New research'
        ) : (
          <>
            What intelligence{' '}
            <span className="bg-linear-to-r from-accent to-cyan bg-clip-text text-transparent">
              do you seek?
            </span>
          </>
        )}
      </h1>
      <p className="mt-2 text-sm text-muted sm:text-base">
        {full
          ? 'Give your agents a question and a decision to inform.'
          : 'Intelligence that works together.'}
      </p>
      <form
        onSubmit={submit}
        className="composer mx-auto mt-6 max-w-[790px] text-left"
      >
        <fieldset
          disabled={create.isPending}
          className="min-w-0 rounded-[19px] bg-panel p-3 sm:p-4"
        >
          <textarea
            aria-label="Research question"
            name="question"
            placeholder="Ask about a market, company, or business idea…"
            className="block w-full resize-none px-1 pt-1 text-base placeholder:text-muted focus:outline-none"
            rows={2}
            required
            minLength={12}
            maxLength={600}
            value={brief.question}
            onChange={(e) => {
              setBrief({ ...brief, question: e.target.value });
              expand(true);
            }}
          />
          <div className="brief-fold" inert={!expanded}>
            <div className="min-h-0 overflow-clip [overflow-clip-margin:5px]">
              <div className="my-4 space-y-3 border-t border-line pt-3">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="market">
                      Target market
                    </label>
                    <input
                      id="market"
                      name="market"
                      required
                      maxLength={160}
                      className="field"
                      placeholder="Country, region or segment"
                      value={brief.market}
                      onChange={(e) =>
                        setBrief({ ...brief, market: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="objective">
                      Decision or goal
                    </label>
                    <input
                      id="objective"
                      name="objective"
                      required
                      maxLength={160}
                      className="field"
                      placeholder="What will this research inform?"
                      value={brief.objective}
                      onChange={(e) =>
                        setBrief({ ...brief, objective: e.target.value })
                      }
                    />
                  </div>
                </div>
                <details className="rounded-lg border border-line px-3 py-2.5">
                  <summary className="cursor-pointer text-sm font-semibold">
                    Optional business context
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div>
                      <label className="field-label" htmlFor="industry">
                        Industry
                      </label>
                      <input
                        name="industry"
                        id="industry"
                        className="field"
                        maxLength={160}
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="context">
                        Background or constraints
                      </label>
                      <textarea
                        name="context"
                        id="context"
                        className="field"
                        rows={3}
                        maxLength={800}
                      />
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </div>
          {create.error && (
            <p role="alert" className="my-3 text-sm text-danger">
              {create.error.message}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <label
                className="flex items-center gap-1.5 rounded-lg bg-soft px-2 text-xs font-medium"
                title="Focused uses up to two specialists. Standard uses up to four."
              >
                <Layers size={15} className="text-accent" />
                <select
                  aria-label="Research depth"
                  className="bg-soft py-2"
                  name="depth"
                  value={depth ?? preferred}
                  onChange={(e) => setDepth(e.target.value)}
                >
                  <option value="focused">Focused</option>
                  <option value="standard">Standard</option>
                </select>
              </label>
              <Button
                variant="ghost"
                aria-label="Show research brief"
                title="Show research brief"
                className="px-2"
                aria-expanded={expanded}
                onClick={() => expand(!expanded)}
              >
                <SlidersHorizontal />
              </Button>
            </div>
            <Button
              type={expanded ? 'submit' : 'button'}
              onClick={
                expanded
                  ? undefined
                  : (e) => {
                      e.preventDefault();
                      expand(true);
                    }
              }
              className="px-3 text-xs sm:px-4 sm:text-sm"
            >
              {create.isPending ? 'Starting…' : 'Launch research'}
              {create.isPending ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <ArrowUpRight />
              )}
            </Button>
          </div>
        </fieldset>
      </form>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {examples.map(({ title, ...example }, i) => {
          const Icon = [ChartSpline, Radar, Lightbulb][i];
          return (
            <button
              key={title}
              title={example.question}
              className="flex items-center gap-2 rounded-full border border-line bg-panel/70 px-3 py-2 text-xs text-muted hover:border-accent hover:text-ink"
              onClick={() => {
                setBrief(example);
                expand(true);
              }}
            >
              <Icon
                size={14}
                className={['text-cyan', 'text-accent', 'text-warning'][i]}
              />
              {title}
            </button>
          );
        })}
      </div>
    </section>
  );
}
