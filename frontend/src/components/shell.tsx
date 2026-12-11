'use client';
import {
  Activity,
  ArrowUpRight,
  ChevronRight,
  History,
  LayoutGrid,
  Menu,
  Moon,
  PanelLeft,
  Plus,
  Settings2,
  Sun,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import { motion } from 'motion/react';
import { spring } from '@/lib/motion';
import { useQuery } from '@tanstack/react-query';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { usePreference } from '@/features/research/preferences';
import { researchApi, useHealth } from '@/features/research/api';
import { Button, buttonVariants } from './ui/button';
import { Reveal } from './transition';
import { cn } from '@/lib/utils';
import './shell.css';

const navigation = [
  { href: '/', title: 'Overview', icon: LayoutGrid },
  { href: '/history', title: 'Research history', icon: History },
  { href: '/settings', title: 'Settings', icon: Settings2 },
];
function Navigation({
  compact,
  close,
}: {
  compact: boolean;
  close?: () => void;
}) {
  const pathname = usePathname();
  const [recent] = usePreference('recent', 'on');
  const { data } = useQuery({
    queryKey: ['research'],
    queryFn: () => researchApi.list(),
    enabled: !compact && recent === 'on',
    refetchInterval: 30000,
  });
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <nav
      className="flex h-full flex-col gap-6 overflow-y-auto overflow-x-hidden p-4"
      aria-label="Workspace"
    >
      <div className="flex h-9 shrink-0 items-center gap-2.5 px-1">
        <Link
          href="/"
          onClick={close}
          aria-label="Synora overview"
          className="flex items-center gap-2.5 text-[23px] font-semibold tracking-[-.045em]"
        >
          <span className="logo" />
          {!compact && 'Synora'}
        </Link>
        {close && (
          <Button
            variant="ghost"
            className="ml-auto"
            aria-label="Close navigation"
            onClick={close}
          >
            <X />
          </Button>
        )}
      </div>
      <Link
        onClick={close}
        href="/new"
        title="New research (Alt+N)"
        className={buttonVariants({
          className: cn(
            'min-h-10 whitespace-nowrap',
            compact ? 'px-0' : 'justify-start',
          ),
        })}
      >
        <Plus />
        {!compact && (
          <>
            New research{' '}
            <kbd className="ml-auto rounded border border-white/25 px-1 text-[10px] max-md:hidden">
              Alt N
            </kbd>
          </>
        )}
      </Link>
      <div className="space-y-1">
        {!compact && <p className="eyebrow mb-3 pl-3">Workspace</p>}
        {navigation.slice(0, 2).map((item) => link(item))}
      </div>
      {recent === 'on' && !compact && !!data?.length && (
        <div className="border-t border-line pt-5">
          <p className="eyebrow mb-3 pl-3">Recent research</p>
          {data.slice(0, 5).map((run) => (
            <Link
              key={run.id}
              className="nav-item text-xs"
              onClick={close}
              href={`/research/${run.id}`}
              title={run.title}
              aria-current={
                pathname === `/research/${run.id}` ? 'page' : undefined
              }
            >
              <span
                className={cn(
                  'size-1.5 shrink-0 rounded-full bg-muted',
                  run.status === 'completed' && 'bg-success',
                  run.status === 'failed' && 'bg-danger',
                  run.status === 'running' && 'animate-pulse bg-cyan',
                )}
              />
              <span className="truncate">{run.title}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="mt-auto space-y-1 border-t border-line pt-3">
        {link(navigation[2])}
        <button
          className="nav-item"
          title="Toggle theme"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        >
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
          {!compact && (
            <>
              <span className="hidden dark:inline">Light mode</span>
              <span className="dark:hidden">Dark mode</span>
            </>
          )}
        </button>
        <a
          className="nav-item"
          title="Open-source project"
          href="https://github.com/yassine-mathlouthi/synora"
          target="_blank"
          rel="noreferrer"
        >
          <ArrowUpRight />
          {!compact && 'Open-source project'}
        </a>
      </div>
    </nav>
  );
  function link({ href, title, icon: Icon }: (typeof navigation)[number]) {
    return (
      <Link
        key={href}
        onClick={close}
        className="nav-item"
        href={href}
        title={title}
        aria-current={pathname === href ? 'page' : undefined}
      >
        <Icon />
        {!compact && title}
      </Link>
    );
  }
}
export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const health = useHealth();
  const [compact, toggle] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (e.altKey && e.code === 'KeyN') {
        e.preventDefault();
        dialog.current?.close();
        router.push('/new');
      }
    }
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [router]);
  const current =
    navigation.find((item) => item.href === pathname)?.title ??
    (pathname === '/new' ? 'New research' : 'Research workspace');
  return (
    <div className="flex min-h-dvh">
      <aside
        data-compact={compact}
        className="rail sticky top-0 z-10 hidden h-dvh shrink-0 md:block"
      >
        <Navigation compact={compact} />
      </aside>
      <dialog
        ref={dialog}
        className="m-0 h-dvh max-h-none w-72 bg-nav text-ink backdrop:bg-black/60"
        aria-label="Navigation"
      >
        <Navigation compact={false} close={() => dialog.current?.close()} />
      </dialog>
      <div className="min-w-0 flex-1">
        <motion.header
          layout="position"
          layoutDependency={compact}
          transition={spring.panel}
          className="flex h-16 items-center gap-3 border-b border-line/70 px-4 text-sm sm:px-7"
        >
          <Button
            className="px-2 md:hidden"
            variant="ghost"
            aria-label="Open navigation"
            onClick={() => dialog.current?.showModal()}
          >
            <Menu />
          </Button>
          <Button
            className="hidden px-2 md:flex"
            aria-expanded={!compact}
            variant="ghost"
            aria-label="Toggle sidebar"
            data-tip={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => toggle(!compact)}
          >
            <PanelLeft />
          </Button>
          <span className="hidden items-center gap-3 text-muted sm:flex">
            Workspace <ChevronRight size={14} />
          </span>
          <span className="font-medium">{current}</span>
          <Link
            href="/settings"
            className={cn(
              'ml-auto flex items-center gap-2 rounded-full border border-line bg-panel/60 px-3 py-1.5 text-xs',
              health.isError ? 'text-danger' : 'text-muted',
            )}
          >
            <Activity
              size={14}
              className={health.isSuccess ? 'text-success' : ''}
            />
            {health.isPending
              ? 'Checking…'
              : health.isError
                ? 'API offline'
                : 'API online'}
          </Link>
        </motion.header>
        <motion.main
          layout="position"
          layoutDependency={compact}
          transition={spring.panel}
          id="main"
          className="mx-auto max-w-[1340px] px-4 pt-7 pb-14 sm:px-7 lg:px-10 xl:px-12"
        >
          <Reveal key={pathname}>{children}</Reveal>
        </motion.main>
      </div>
    </div>
  );
}
