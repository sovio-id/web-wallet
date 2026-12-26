import { buttonVariants } from '@heroui/react/button';
import { Spinner } from '@heroui/react/spinner';
import { Button } from '@heroui/react/button';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import wordmark from '../assets/sovio-wordmark.png';
import { useI18n } from '../i18n';

/** The shipped wordmark, used as a mask so its black letters can follow the theme. The dot stays yellow. */
export function Wordmark() {
  return (
    <span aria-label="Sovio" className="relative block h-[26px] w-[76px]" role="img">
      <span
        className="absolute inset-0 bg-ink"
        style={{ mask: `url(${wordmark}) center / contain no-repeat`, WebkitMask: `url(${wordmark}) center / contain no-repeat` }}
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

export function ButtonLink({ to, children, variant = 'primary', className = '' }: {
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
    <div className="mx-auto max-w-xl space-y-6 py-10 sm:py-20">
      <PageTitle>{title}</PageTitle>
      {children}
      <div>{action}</div>
    </div>
  );
}

export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-(--sovio-space-page) border-t border-line bg-background px-(--sovio-space-page) pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:mx-0 sm:px-0">
      {children}
    </div>
  );
}
