'use client';

import {
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Flag,
  ListChecks,
  Search,
  TriangleAlert,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { agents, specialists } from './agents';
import { EvidenceCoverage } from './coverage';
import { SourceDrawer } from './evidence';
import type { Finding, Report, Source } from './types';

const specialistTitle = {
  market: 'Market analysis',
  competitor: 'Competitors',
  financial: 'Financial analysis',
  risk: 'Risks',
};
const findingType = (finding: Finding) =>
  finding.kind !== 'fact'
    ? finding.kind
    : (finding.assessment?.verdict ?? 'not assessed');

export function ResearchDashboard({
  report,
  financialScenario,
}: {
  report: Report;
  financialScenario?: ReactNode;
}) {
  const [evidence, setEvidence] = useState<Source[] | null>(null);
  const supported = report.findings.filter(
    (finding) => finding.assessment?.verdict === 'supported',
  );
  const referenced = new Set(
    supported.flatMap((finding) => finding.source_ids),
  );
  const sections = specialists
    .map((id) => ({
      id,
      findings: report.findings.filter((finding) => finding.agent === id),
    }))
    .filter((section) => section.findings.length > 0);
  const showSources = (ids: string[]) =>
    setEvidence(report.sources.filter((source) => ids.includes(source.id)));
  const metrics = [
    {
      label: 'Supported claims',
      count: supported.length,
      icon: BadgeCheck,
      detail: 'Marked supported by the verifier',
    },
    {
      label: 'Supporting sources',
      count: referenced.size,
      icon: BookOpen,
      detail: `${report.sources.length} distinct sources collected`,
    },
    {
      label: 'Research gaps',
      count: report.gaps.length,
      icon: Search,
      detail: 'Questions still needing evidence',
    },
  ];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="space-y-5"
    >
      <section className="card bg-linear-to-r from-tint to-panel p-5">
        <p className="eyebrow mb-2 flex items-center gap-2">
          <Flag size={14} className="text-accent" /> Executive recommendation
        </p>
        <h2 className="max-w-4xl text-xl font-semibold leading-8 tracking-tight">
          {report.strategy.recommendation}
        </h2>
        {report.strategy.finding_ids.length > 0 && (
          <div
            className="mt-4 flex flex-wrap gap-2"
            aria-label="Findings behind the recommendation"
          >
            {report.strategy.finding_ids.map((id) => {
              const finding = supported.find((item) => item.id === id);
              return (
                finding && (
                  <Button
                    key={id}
                    variant="outline"
                    className="h-auto min-h-8 max-w-full text-left text-xs"
                    onClick={() => showSources(finding.source_ids)}
                  >
                    <span className="truncate">{finding.title}</span>
                    <ArrowUpRight />
                  </Button>
                )
              );
            })}
          </div>
        )}
        {report.strategy.caveats.length > 0 && (
          <details className="mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer text-sm font-semibold">
              Caveats ({report.strategy.caveats.length})
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
              {report.strategy.caveats.map((caveat, index) => (
                <li key={index}>{caveat}</li>
              ))}
            </ul>
          </details>
        )}
      </section>
      <section
        aria-label="Research evidence at a glance"
        className="grid gap-3 sm:grid-cols-3"
      >
        {metrics.map(({ label, count, icon: Icon, detail }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{label}</h2>
              <Icon
                size={17}
                style={{
                  color:
                    label === 'Research gaps'
                      ? 'var(--warning)'
                      : 'var(--success)',
                }}
              />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">{count}</p>
            <p className="mt-1 text-xs text-muted">{detail}</p>
          </div>
        ))}
      </section>
      {sections.length ? (
        <EvidenceCoverage sections={sections} />
      ) : (
        <p className="card p-5 text-sm text-warning">
          No specialist findings were returned. Review the gaps and refine your
          question before rerunning.
        </p>
      )}
      {sections.map(({ id, findings }) => {
        const Icon = agents[id].icon;
        return (
          <section key={id} className="card p-5">
            <h2 className="section-title flex items-center gap-2">
              <Icon size={18} style={{ color: `var(--${id})` }} />
              {specialistTitle[id]}
            </h2>
            <ul className="mt-4 grid items-start gap-2.5 lg:grid-cols-2">
              {findings.map((finding) => (
                <li key={finding.id}>
                  <details className="rounded-lg border border-line bg-surface p-3">
                    <summary className="cursor-pointer text-sm font-semibold">
                      <span>{finding.title}</span>
                      <span
                        className={cn(
                          'ml-2 inline-block text-xs font-medium capitalize',
                          findingType(finding) === 'supported'
                            ? 'text-success'
                            : findingType(finding) === 'conflicting'
                              ? 'text-danger'
                              : 'text-muted',
                        )}
                      >
                        {findingType(finding)}
                      </span>
                    </summary>
                    <p className="mt-2 text-sm leading-6 text-muted">
                      {finding.detail}
                    </p>
                    {finding.assessment && (
                      <p className="mt-2 text-xs leading-5 text-muted">
                        <strong>Evidence review:</strong>{' '}
                        {finding.assessment.reason}
                      </p>
                    )}
                    {finding.source_ids.length > 0 && (
                      <Button
                        variant="ghost"
                        className="mt-2 px-0 text-xs text-accent"
                        onClick={() => showSources(finding.source_ids)}
                      >
                        <BookOpen /> Inspect {finding.source_ids.length}{' '}
                        {finding.source_ids.length === 1 ? 'source' : 'sources'}
                      </Button>
                    )}
                  </details>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <section className="card p-5">
        <h2 className="section-title flex items-center gap-2">
          <ListChecks size={18} className="text-accent" /> Recommended next
          steps
        </h2>
        <ol className="mt-3 space-y-2.5">
          {report.strategy.next_steps.map((step, index) => (
            <li
              key={index}
              className="flex items-start gap-2.5 text-sm leading-6 text-muted"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-tint text-xs font-bold text-accent">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </section>
      {financialScenario}
      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="section-title">Sources and research gaps</h2>
            <p className="mt-1 text-sm text-muted">
              Review retrieved excerpts and see where evidence is missing.
            </p>
          </div>
          {report.sources.length > 0 && (
            <Button
              variant="outline"
              onClick={() => setEvidence(report.sources)}
            >
              <BookOpen /> Browse {report.sources.length} sources
            </Button>
          )}
        </div>
        {report.sources.length === 0 && (
          <p className="mt-4 text-sm text-muted">
            No public sources were retrieved for this report.
          </p>
        )}
        {report.gaps.length > 0 && (
          <details className="mt-4 rounded-lg border border-line bg-surface p-3">
            <summary className="cursor-pointer text-sm font-semibold">
              <TriangleAlert size={15} className="mr-1.5 inline text-accent" />{' '}
              Review {report.gaps.length} research gaps
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
              {report.gaps.map((gap, index) => (
                <li key={index}>{gap}</li>
              ))}
            </ul>
          </details>
        )}
      </section>
      <SourceDrawer sources={evidence} onClose={() => setEvidence(null)} />
    </motion.div>
  );
}
