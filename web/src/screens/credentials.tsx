import { Link } from 'react-router';
import { gateway } from '../api/gateway';
import { SAMPLE_OFFER, SAMPLE_REQUEST } from '../api/mock';
import { CardStack } from '../components/credential-card';
import { PlusIcon } from '../components/icons';
import { ButtonLink, LoadState, Panel, ScreenTop, useLoad } from '../components/ui';
import { useI18n } from '../i18n';

export function Component() {
  const { t } = useI18n();
  const { data, failed, retry } = useLoad(gateway.listCredentials);
  if (!data) return <LoadState failed={failed} retry={retry} />;

  // DEMO: the gateway has no inbox for OpenID4VC. Real offers and requests arrive as links or QR codes.
  const waiting = [
    {
      to: `/offer?uri=${encodeURIComponent(SAMPLE_OFFER)}`,
      label: t('waitingOffer'),
      show: !data.some(({ id }) => id === 'cred-health')
    },
    {
      to: `/request?uri=${encodeURIComponent(SAMPLE_REQUEST)}`,
      label: t('waitingRequest'),
      show: data.some(({ id }) => id === 'cred-identity')
    }
  ].filter(({ show }) => show);

  return (
    <>
      <ScreenTop
        action={
          <ButtonLink className="px-6" to="/add">
            <PlusIcon />
            {t('add')}
          </ButtonLink>
        }
        label={t(data.length === 1 ? 'countOne' : 'countOther', { n: data.length })}
        title={t('listTitle')}
      />
      <Panel>
        <div className="grid gap-9 lg:grid-cols-[1fr_minmax(20rem,27rem)] lg:gap-24">
          <div className="space-y-5 lg:sticky lg:top-10 lg:self-start">
            {waiting.length > 0 && (
              <section className="space-y-4">
                <h2>{t('waiting')}</h2>
                <ul className="group-box">
                  {waiting.map(({ to, label }) => (
                    <li key={to}>
                      <Link className="group flex min-h-18 items-center gap-4 py-3" to={to}>
                        <span
                          aria-hidden="true"
                          className="size-2.5 shrink-0 rounded-full bg-attention ring-1 ring-ink/25"
                        />
                        <span className="flex-1">{label}</span>
                        <span className="font-medium text-action underline-offset-4 group-hover:underline">
                          {t('review')}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <p className="max-w-sm text-balance text-soft">{t('promise')}</p>
          </div>
          {data.length === 0 ? <p className="max-w-md">{t('empty')}</p> : <CardStack credentials={data} />}
        </div>
      </Panel>
    </>
  );
}
