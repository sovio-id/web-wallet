import { Link } from 'react-router';
import { gateway } from '../api/gateway';
import { SAMPLE_OFFER, SAMPLE_REQUEST } from '../api/mock';
import { CredentialCard } from '../components/credential-card';
import { PlusIcon } from '../components/icons';
import { ButtonLink, LoadState, PageTitle, useLoad } from '../components/ui';
import { useI18n } from '../i18n';

export function Component() {
  const { t } = useI18n();
  const { data, failed, retry } = useLoad(gateway.listCredentials);
  if (!data) return <LoadState failed={failed} retry={retry} />;

  // DEMO: the gateway has no inbox for OpenID4VC. Real offers and requests arrive as links or QR codes.
  const waiting = [
    { to: `/offer?uri=${encodeURIComponent(SAMPLE_OFFER)}`, label: t('waitingOffer'), show: !data.some(({ id }) => id === 'cred-health') },
    { to: `/request?uri=${encodeURIComponent(SAMPLE_REQUEST)}`, label: t('waitingRequest'), show: data.some(({ id }) => id === 'cred-identity') }
  ].filter(({ show }) => show);

  return (
    <div className="space-y-(--sovio-space-block)">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-5">
        <PageTitle>{t('listTitle')}</PageTitle>
        <ButtonLink className="px-5" to="/add">
          <PlusIcon />
          {t('add')}
        </ButtonLink>
      </div>

      {waiting.length > 0 && (
        <section aria-label={t('waiting')}>
          <ul className="divide-y divide-line border-y border-line">
            {waiting.map(({ to, label }) => (
              <li key={to}>
                <Link className="group flex min-h-16 items-center gap-4 py-3" to={to}>
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-attention ring-1 ring-ink/25" />
                  <span className="flex-1">{label}</span>
                  <span className="font-semibold text-action underline-offset-4 group-hover:underline">{t('review')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data.length === 0 ? (
        <p className="max-w-md text-soft">{t('empty')}</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((credential) => (
            <li key={credential.id}>
              <Link className="block rounded-card! transition-transform duration-200 hover:-translate-y-0.5" to={`/credentials/${credential.id}`}>
                <CredentialCard credential={credential} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
