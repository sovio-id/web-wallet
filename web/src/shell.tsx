import { NavLink, Outlet, ScrollRestoration, Link, useLocation } from 'react-router';
import { CardIcon, ClockIcon, GearIcon } from './components/icons';
import { Wordmark } from './components/ui';
import { useI18n } from './i18n';

export function Shell() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  // Reviewing an offer or a request is one task with its own action bar, so phones drop the nav there.
  const inTask = pathname === '/offer' || pathname === '/request';
  const links = [
    { to: '/', label: t('navCredentials'), Icon: CardIcon, active: pathname === '/' || pathname.startsWith('/credentials') },
    { to: '/activity', label: t('navActivity'), Icon: ClockIcon, active: pathname === '/activity' },
    { to: '/settings', label: t('navSettings'), Icon: GearIcon, active: pathname === '/settings' }
  ];
  return (
    <div className="mx-auto flex min-h-dvh max-w-[64rem] flex-col px-(--sovio-space-page)">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-30 focus:rounded-control focus:bg-action focus:px-4 focus:py-2 focus:text-background"
        href="#content"
      >
        {t('skip')}
      </a>
      <header className="flex items-center justify-between py-5 sm:py-7">
        <Link className="p-1 -m-1" to="/">
          <Wordmark />
        </Link>
        {/* One nav: a bottom bar on phones, inline in the header from 640px. */}
        <nav
          aria-label={t('nav')}
          className={`fixed inset-x-0 bottom-0 z-20 border-t border-line bg-background pb-[env(safe-area-inset-bottom)] sm:static sm:block sm:border-0 sm:pb-0 ${inTask ? 'hidden' : ''}`}
        >
          <ul className="flex h-18 sm:h-auto sm:gap-8">
            {links.map(({ to, label, Icon, active }) => (
              <li className="flex-1 sm:flex-none" key={to}>
                <NavLink
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-0.5 text-sm sm:min-h-11 sm:text-base ${
                    active ? 'font-semibold text-action' : 'text-soft hover:text-ink'
                  }`}
                  to={to}
                >
                  <Icon className="sm:hidden" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main className={`flex-1 pt-4 sm:pt-10 sm:pb-16 ${inTask ? 'pb-0' : 'pb-28'}`} id="content" tabIndex={-1}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  );
}
