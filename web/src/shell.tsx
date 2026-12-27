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
      <header className="flex items-center justify-between py-5 sm:py-6">
        <Link className="-m-1 p-1" to="/">
          <Wordmark />
        </Link>
        {/* One floating pill: at the bottom on phones, in the header from 640px. */}
        <nav
          aria-label={t('nav')}
          className={`fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-20 -translate-x-1/2 rounded-full bg-(--sovio-float) p-1.5 shadow-float sm:static sm:block sm:translate-x-0 ${inTask ? 'hidden' : ''}`}
        >
          <ul className="flex gap-1">
            {links.map(({ to, label, Icon, active }) => (
              <li key={to}>
                {/* On phones only the current screen shows its name; the others keep it for screen readers. */}
                <Link
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-12 min-w-14 items-center justify-center gap-2 rounded-full! px-4 text-(length:--sovio-text-small) whitespace-nowrap sm:min-h-11 ${
                    active ? 'bg-(--sovio-float-current) font-medium text-action' : 'text-soft hover:text-ink'
                  }`}
                  to={to}
                >
                  <Icon />
                  <span className={active ? '' : 'max-sm:sr-only'}>{label}</span>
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
