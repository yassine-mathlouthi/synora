'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useDeferredValue, useState } from 'react';
import { Button } from '@/components/ui/button';
import { researchApi } from '@/features/research/api';
import { LoadingRows, ProjectList } from '@/features/research/project-list';

export default function History() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const query = useDeferredValue(search.trim());
  const runs = useQuery({
    queryKey: ['research', query, status, page],
    queryFn: () => researchApi.list(query, status, page * 30),
    placeholderData: keepPreviousData,
  });
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow mb-2">Research library</p>
        <h1 className="page-title">Research history</h1>
        <p className="mt-2 text-sm text-muted">
          Reopen reports, inspect previous runs, or rerun an investigation.
        </p>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative w-full sm:max-w-sm">
          <Search
            size={16}
            className="pointer-events-none absolute top-3.5 left-3 text-muted"
          />
          <input
            aria-label="Search project titles"
            maxLength={120}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search project titles…"
            className="field pl-9"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
          className="field sm:w-40"
        >
          <option value="">All statuses</option>
          {['queued', 'running', 'completed', 'failed', 'cancelled'].map(
            (value) => (
              <option value={value} key={value}>
                {value}
              </option>
            ),
          )}
        </select>
      </div>
      <div className="card overflow-hidden" aria-busy={runs.isFetching}>
        {runs.isPending ? (
          <LoadingRows />
        ) : runs.error ? (
          <p role="alert" className="p-5 text-sm text-danger">
            {runs.error.message}
          </p>
        ) : (
          <ProjectList
            projects={runs.data ?? []}
            empty={
              query || status
                ? 'No matching projects. Try changing your filters.'
                : undefined
            }
          />
        )}
      </div>
      {(page > 0 || runs.data?.length === 30) && (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            disabled={page === 0 || runs.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <span className="px-2 text-sm text-muted">Page {page + 1}</span>
          <Button
            variant="outline"
            disabled={
              runs.data?.length !== 30 || runs.isFetching || page >= 333
            }
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
