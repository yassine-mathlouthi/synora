'use client';

import {
  ArrowUpRight,
  BookOpen,
  Crosshair,
  LayoutDashboard,
  Plus,
  Settings2,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const navigation = [
  { href: '/', title: 'Overview', icon: LayoutDashboard },
  { href: '/history', title: 'Research history', icon: BookOpen },
  { href: '/settings', title: 'Settings', icon: Settings2 },
];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const current =
    navigation.find(({ href }) => href === pathname)?.title ??
    (pathname === '/new' ? 'New research' : 'Research workspace');
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[214px_minmax(0,1fr)]">
      <aside className="workspace-nav flex flex-col gap-5 border-b border-nav-line bg-nav px-4 py-4 text-nav-ink md:sticky md:top-0 md:h-dvh md:gap-8 md:border-r md:border-b-0 md:py-6">
        <div className="flex items-center justify-between gap-3 md:block">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-md md:px-2"
            aria-label="ResearchAI overview"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-action text-action-ink">
              <Crosshair size={20} />
            </span>
            <span className="text-base font-bold tracking-tight">
              Research<span className="text-action">AI</span>
              <small className="block text-[10px] font-medium tracking-wide text-nav-muted">
                INTELLIGENCE STUDIO
              </small>
            </span>
          </Link>
          <Link href="/new" className={cn(buttonVariants(), 'md:hidden')}>
            <Plus /> <span>New research</span>
          </Link>
        </div>
        <div className="space-y-5">
          <Link
            href="/new"
            className={cn(
              buttonVariants(),
              'hidden w-full justify-start md:inline-flex',
            )}
          >
            <Plus /> New research
          </Link>
          <nav aria-label="Workspace" className="flex flex-wrap gap-1 md:grid">
            <p className="eyebrow mb-2 hidden px-3 text-nav-muted md:block">
              Workspace
            </p>
            {navigation.map(({ href, title, icon: Icon }) => {
              const active =
                pathname === href ||
                (href === '/history' && pathname.startsWith('/research/'));
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium',
                    active
                      ? 'bg-nav-active text-action'
                      : 'text-nav-muted hover:bg-nav-active hover:text-nav-ink',
                  )}
                >
                  <Icon size={16} />
                  {title}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="mt-auto hidden border-t border-nav-line px-2 pt-4 text-xs md:block">
          <a
            className="flex items-center justify-between text-nav-muted hover:text-nav-ink"
            href="https://github.com/yassine-mathlouthi/synora"
            target="_blank"
            rel="noreferrer"
          >
            Open-source project <ArrowUpRight size={14} />
          </a>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="hidden h-15 items-center justify-between border-b border-line bg-panel px-7 text-sm md:flex">
          <span>
            <span className="text-muted">Workspace</span>
            <span className="mx-2.5 text-muted">/</span>
            <strong className="font-semibold">{current}</strong>
          </span>
          <span className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-accent" /> Research
            console
          </span>
        </header>
        <main
          id="main"
          className="mx-auto w-full max-w-350 px-4 pt-7 pb-12 sm:px-7 lg:px-9 lg:pt-9"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
