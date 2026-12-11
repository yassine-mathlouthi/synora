'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Binary,
  Compass,
  FlaskConical,
  LoaderCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { researchApi } from '@/features/research/api';
import { preferredProvider } from '@/features/research/preferences';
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

export default function NewResearch() {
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
      depth: value('depth') === 'focused' ? 'focused' : 'standard',
      provider: preferredProvider() || null,
    };
    create.mutate(request);
  }
  return (
    <div className="space-y-6">
      <header>
        <p className="eyebrow mb-2">Start an investigation</p>
        <h1 className="page-title">New research</h1>
        <p className="mt-2 text-sm text-muted">
          Tell the agent team what decision you’re trying to make.
        </p>
      </header>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_310px]">
        <form className="card p-5 sm:p-6" onSubmit={submit}>
          <fieldset disabled={create.isPending} className="min-w-0 space-y-4">
            <legend className="section-title mb-4 flex items-center gap-2">
              <Compass size={19} className="text-accent" /> Research brief
            </legend>
            <div>
              <label className="field-label" htmlFor="question">
                Research question
              </label>
              <textarea
                id="question"
                name="question"
                className="field min-h-24 resize-y"
                placeholder="What business idea, company, or opportunity are you exploring?"
                rows={3}
                required
                minLength={12}
                maxLength={600}
                value={brief.question}
                onChange={(e) =>
                  setBrief({ ...brief, question: e.target.value })
                }
              />
            </div>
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
            <div>
              <label className="field-label" htmlFor="depth">
                Research depth
              </label>
              <select
                id="depth"
                name="depth"
                className="field"
                defaultValue="standard"
              >
                <option value="standard">
                  Standard · up to four specialists
                </option>
                <option value="focused">Focused · up to two specialists</option>
              </select>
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
            {create.error && (
              <p role="alert" className="text-sm text-danger">
                {create.error.message}
              </p>
            )}
            <div className="flex justify-end border-t border-line pt-4">
              <Button type="submit">
                {create.isPending ? (
                  <LoaderCircle className="animate-spin" />
                ) : (
                  <ArrowRight />
                )}{' '}
                {create.isPending ? 'Starting research…' : 'Start research'}
              </Button>
            </div>
          </fieldset>
        </form>
        <aside className="card p-5">
          <h2 className="section-title flex items-center gap-2">
            <FlaskConical size={18} className="text-accent" /> Try an example
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Load a brief and tailor it to your decision.
          </p>
          <ul className="mt-4 space-y-2">
            {examples.map(({ title, ...example }) => (
              <li key={title}>
                <button
                  type="button"
                  className="w-full rounded-lg border border-line p-3 text-left hover:bg-soft"
                  onClick={() => setBrief(example)}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <Binary size={15} className="text-accent" /> {title}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-muted">
                    {example.question}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
