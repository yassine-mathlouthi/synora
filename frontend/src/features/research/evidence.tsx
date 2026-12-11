'use client';

import { ArrowUpRight, ExternalLink, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/utils';
import type { Source } from './types';

export function SourceDrawer({
  sources,
  onClose,
}: {
  sources: Source[] | null;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = sources !== null;
  useEffect(() => {
    const node = dialog.current;
    if (open && !node?.open) node?.showModal();
    else if (!open && node?.open) node.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="evidence-title"
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-lg border-l border-line bg-panel text-ink shadow-xl backdrop:bg-black/40"
    >
      <div className="sticky top-0 flex justify-between gap-4 border-b border-line bg-panel px-5 py-4">
        <div>
          <p className="eyebrow mb-1">Evidence explorer</p>
          <h2 className="section-title" id="evidence-title">
            Sources ({sources?.length ?? 0})
          </h2>
        </div>
        <Button variant="ghost" aria-label="Close sources" onClick={onClose}>
          <X />
        </Button>
      </div>
      <ul className="space-y-3 p-5">
        {sources?.map((source) => (
          <li key={source.id} className="card p-4">
            <div className="flex justify-between gap-2">
              <span className="eyebrow">
                {source.publisher} · {source.reliability}
              </span>
              <ExternalLink
                aria-hidden="true"
                size={15}
                className="shrink-0 text-accent"
              />
            </div>
            <h3 className="mt-2 text-sm font-bold">{source.title}</h3>
            <p className="mt-1 text-xs text-muted">
              Retrieved {formatDate(source.retrieved_at)}
            </p>
            <blockquote className="my-3 border-l-2 border-line pl-3 text-sm leading-6 text-muted">
              {source.excerpt}
            </blockquote>
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded text-sm font-semibold text-accent hover:underline"
            >
              Read original source <ArrowUpRight size={14} />
            </a>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
