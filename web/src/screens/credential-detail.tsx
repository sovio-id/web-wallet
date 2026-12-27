import { AlertDialog } from '@heroui/react/alert-dialog';
import { Button } from '@heroui/react/button';
import { Disclosure } from '@heroui/react/disclosure';
import { Link, useNavigate, useParams } from 'react-router';
import { gateway } from '../api/gateway';
import { claimLabel, CredentialCard } from '../components/credential-card';
import { BackIcon } from '../components/icons';
import { ButtonLink, LabelLine, LoadState, Outcome, PageTitle, Panel, useLoad } from '../components/ui';
import { useI18n } from '../i18n';

export function Component() {
  const { id } = useParams();
  const { t, localized, claim, date } = useI18n();
  const navigate = useNavigate();
  const { data: credential, loading, failed, retry } = useLoad(() => gateway.getCredential(id!));

  if (loading || failed) return <LoadState failed={failed} retry={retry} />;
  if (!credential) return <Outcome action={<ButtonLink to="/">{t('done')}</ButtonLink>} title={t('notFound')} />;

  const name = localized(credential.metadata.display);
  const remove = async () => {
    await gateway.deleteCredential({ credentialType: credential.type, credentialId: credential.id });
    navigate('/', { replace: true });
  };

  return (
    <>
      <Link
        className="-ml-1.5 mt-2 mb-4 inline-flex min-h-11 items-center gap-1 self-start font-medium text-action"
        to="/"
      >
        <BackIcon />
        {t('back')}
      </Link>
      <Panel>
        <div className="grid items-start gap-8 md:grid-cols-[minmax(17rem,24rem)_1fr] lg:gap-16">
          <div className="md:sticky md:top-8">
            <CredentialCard credential={credential} />
          </div>
          <div className="min-w-0 space-y-8">
            {/* On phones the card right above already shows the name. */}
            <div className="space-y-2 max-md:sr-only">
              <LabelLine>{credential.issuerName}</LabelLine>
              <PageTitle>{name}</PageTitle>
            </div>
            <section aria-label={t('details')}>
              <dl className="group-box">
                {Object.entries(credential.claims).map(([key, value]) => (
                  <div className="grid gap-x-6 py-3.5 sm:grid-cols-[11rem_1fr]" key={key}>
                    <dt className="text-soft">{claimLabel(credential, key, localized)}</dt>
                    <dd className="font-medium break-words">{claim(key, value)}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <Disclosure>
              <Disclosure.Heading level={2}>
                <Button className="-ml-4" slot="trigger" variant="ghost">
                  {t('technical')}
                  <Disclosure.Indicator />
                </Button>
              </Disclosure.Heading>
              <Disclosure.Content>
                <dl className="grid gap-x-6 gap-y-3 pt-3 text-(length:--sovio-text-small) sm:grid-cols-[11rem_1fr] [&_dt]:text-soft">
                  <dt>{t('received')}</dt>
                  <dd>{date(credential.receivedAt)}</dd>
                  <dt>{t('format')}</dt>
                  <dd>{credential.type}</dd>
                  {credential.issuerId && (
                    <>
                      <dt>{t('issuerId')}</dt>
                      <dd className="break-all">{credential.issuerId}</dd>
                    </>
                  )}
                </dl>
              </Disclosure.Content>
            </Disclosure>

            <AlertDialog>
              <Button className="-ml-4 text-bad" variant="ghost">
                {t('remove')}
              </Button>
              {/* HeroUI ignores Escape here by default. Cancelling is always safe, so allow it. */}
              <AlertDialog.Backdrop isKeyboardDismissDisabled={false}>
                <AlertDialog.Container>
                  <AlertDialog.Dialog className="sm:max-w-[26rem]">
                    <AlertDialog.Header>
                      <AlertDialog.Heading>{t('removeTitle', { name })}</AlertDialog.Heading>
                    </AlertDialog.Header>
                    <AlertDialog.Body>
                      <p>{t('removeBody', { issuer: credential.issuerName })}</p>
                    </AlertDialog.Body>
                    <AlertDialog.Footer>
                      <Button slot="close" variant="tertiary">
                        {t('keep')}
                      </Button>
                      <Button onPress={remove} variant="danger">
                        {t('remove')}
                      </Button>
                    </AlertDialog.Footer>
                  </AlertDialog.Dialog>
                </AlertDialog.Container>
              </AlertDialog.Backdrop>
            </AlertDialog>
          </div>
        </div>
      </Panel>
    </>
  );
}
