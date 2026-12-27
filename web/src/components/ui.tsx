import { buttonVariants } from '@heroui/react/button';
import { Spinner } from '@heroui/react/spinner';
import { Button } from '@heroui/react/button';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { destroyAnnouncer } from 'react-aria/private/live-announcer/LiveAnnouncer';
import { Link } from 'react-router';
import wordmark from '../assets/sovio-wordmark.png';
import { useI18n } from '../i18n';

/** The shipped wordmark, used as a mask so its black letters can follow the theme. The dot stays yellow. */
export function Wordmark() {
  return (
    <span aria-label="Sovio" className="relative block h-[26px] w-[76px]" role="img">
      <span
        className="absolute inset-0 bg-ink"
        style={{
          mask: `url(${wordmark}) center / contain no-repeat`,
          WebkitMask: `url(${wordmark}) center / contain no-repeat`
        }}
      />
      <span className="absolute top-0 left-[63.4%] size-[5px] rounded-full bg-attention" />
    </span>
  );
}

/** Page heading. Takes focus on arrival so screen reader and keyboard users start in the right place. */
export function PageTitle({ children, className }: { children: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = `${children} · Sovio Wallet`;
  }, [children]);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1 className={className} ref={ref} tabIndex={-1}>
      {children}
    </h1>
  );
}

export function ButtonLink({
  to,
  children,
  variant = 'primary',
  className = ''
}: {
  to: string;
  children: ReactNode;
  variant?: 'primary' | 'tertiary';
  className?: string;
}) {
  return (
    <Link className={`${buttonVariants({ variant })} ${className}`} to={to}>
      {children}
    </Link>
  );
}

/**
 * The main button of a task. While it works it cannot be pressed again, and screen readers hear "loading".
 * React Aria announces that by pointing at this button for 7 seconds. The task often ends sooner and the button
 * goes away, which would leave an announcement with no text, so it is removed together with the button.
 */
export function TaskButton({ busy, children, onPress }: { busy: boolean; children: ReactNode; onPress: () => void }) {
  const { t } = useI18n();
  useEffect(() => destroyAnnouncer, []);
  return (
    <Button className="flex-[2] basis-40" isPending={busy} onPress={onPress}>
      {children}
      {busy && <span className="sr-only">{t('loading')}</span>}
    </Button>
  );
}

export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<{ data?: T; loading: boolean; failed: boolean }>({ loading: true, failed: false });
  const loadRef = useRef(load);
  const run = useCallback(() => {
    let current = true;
    setState({ loading: true, failed: false });
    loadRef.current().then(
      (data) => current && setState({ data, loading: false, failed: false }),
      () => current && setState({ loading: false, failed: true })
    );
    return () => {
      current = false;
    };
  }, []);
  useEffect(run, [run]);
  return { ...state, retry: run };
}

/** What to show while a screen has no data: a spinner, or the reason and a way out. */
export function LoadState({ failed, retry }: { failed: boolean; retry: () => void }) {
  const { t } = useI18n();
  return failed ? (
    <div className="space-y-4 py-16" role="alert">
      <p>{t('failed')}</p>
      <Button onPress={retry}>{t('retry')}</Button>
    </div>
  ) : (
    <div className="flex min-h-[50vh] items-center justify-center" role="status">
      <Spinner aria-hidden="true" />
      <span className="sr-only">{t('loading')}</span>
    </div>
  );
}

/** The end of a flow: what happened, and the one place to go next. */
export function Outcome({ title, children, action }: { title: string; children?: ReactNode; action: ReactNode }) {
  return (
    <Panel task>
      <div className="space-y-7 py-4 sm:py-10">
        <PageTitle>{title}</PageTitle>
        {children}
        <div>{action}</div>
      </div>
    </Panel>
  );
}

/**
 * A white panel on the tinted page. On phones it is a sheet that runs to the edges and the bottom.
 * `task` is one narrow sheet for one decision.
 */
export function Panel({ children, task = false }: { children: ReactNode; task?: boolean }) {
  return (
    <div
      className={`-mx-(--sovio-space-page) flex-1 rounded-t-panel bg-surface p-(--sovio-space-panel) pt-8 shadow-panel sm:mx-0 sm:flex-none sm:rounded-panel sm:pt-(--sovio-space-panel) ${
        task ? 'sm:mx-auto sm:mt-6 sm:w-full sm:max-w-[42rem]' : 'max-sm:pb-10'
      }`}
    >
      {children}
    </div>
  );
}

/** The small line above a heading. Only for text that says something, such as a count or an issuer. */
export function LabelLine({ children }: { children: ReactNode }) {
  return <p className="label-line">{children}</p>;
}

/** The heading of a top-level screen, large and directly on the page. */
export function ScreenTop({ label, title, action }: { label?: string; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6 pt-4 pb-8 sm:pt-10 sm:pb-12">
      <div className="space-y-2">
        {label && <LabelLine>{label}</LabelLine>}
        <PageTitle className="text-(length:--sovio-text-display) tracking-(--sovio-tracking-display)">
          {title}
        </PageTitle>
      </div>
      {action}
    </div>
  );
}

/** Stays in reach at the bottom of a task panel, and covers its full width. */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-(--sovio-space-panel) -mb-(--sovio-space-panel) rounded-b-panel bg-surface px-(--sovio-space-panel) pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-7 before:bg-linear-to-t before:from-surface before:to-transparent max-sm:rounded-none">
      {children}
    </div>
  );
}
