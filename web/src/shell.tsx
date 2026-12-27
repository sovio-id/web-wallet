import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { CardIcon, ClockIcon, GearIcon } from './components/icons';
import { Wordmark } from './components/ui';
import { useI18n } from './i18n';

export function Shell() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  // Reviewing an offer or a request is one task with its own action bar, so phones drop the nav there.
  const inTask = pathname === '/offer' || pathname === '/request';
  const links = [
    {
      to: '/',
      label: t('navCredentials'),
      Icon: CardIcon,
      active: pathname === '/' || pathname.startsWith('/credentials')
    },
    { to: '/activity', label: t('navActivity'), Icon: ClockIcon, active: pathname === '/activity' },
    { to: '/settings', label: t('navSettings'), Icon: GearIcon, active: pathname === '/settings' }
  ];
  return (
    <div className="mx-auto flex min-h-dvh max-w-[76rem] flex-col px-(--sovio-space-page)">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:rounded-control focus:bg-action focus:px-4 focus:py-2 focus:text-(--sovio-on-action)"
        href="#content"
      >
        {t('skip')}
      </a>
      {/* On phones the header is only a wrapper, so the nav can be the last row of the page column. */}
      <header className="max-sm:contents sm:flex sm:items-center sm:justify-between sm:py-6">
        <Link className="-m-1 p-1 max-sm:my-4 max-sm:self-start" to="/">
          <Wordmark />
        </Link>
        {/*
         * Phones: a solid bar docked to the bottom. It is sticky, not fixed, so it takes up room and the
         * page always ends above it. From 640px: a pill in the header.
         */}
        <nav
          aria-label={t('nav')}
          className={`z-20 bg-(--sovio-float) max-sm:sticky max-sm:bottom-0 max-sm:order-last max-sm:-mx-(--sovio-space-page) max-sm:border-t max-sm:border-line max-sm:px-2 max-sm:pt-1.5 max-sm:pb-[calc(0.375rem+env(safe-area-inset-bottom))] sm:block sm:rounded-full sm:p-1.5 sm:shadow-float ${inTask ? 'hidden' : ''}`}
        >
          <ul className="flex gap-1 max-sm:grid max-sm:grid-cols-3">
            {links.map(({ to, label, Icon, active }) => (
              <li key={to}>
                <Link
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full min-h-12 items-center justify-center gap-x-2 rounded-control px-1 py-1 text-center text-(length:--sovio-label-size) leading-tight in-[:lang(hi)]:leading-normal in-[:lang(ta)]:leading-normal max-sm:flex-col sm:min-h-11 sm:rounded-full! sm:px-4 sm:py-0 sm:text-(length:--sovio-text-small) sm:leading-(--sovio-leading-body) sm:whitespace-nowrap ${
                    active ? 'bg-(--sovio-float-current) font-medium text-action' : 'text-soft hover:text-ink'
                  }`}
                  to={to}
                >
                  <Icon />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="flex flex-1 flex-col sm:pb-20" id="content" tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
