import { Button } from '@heroui/react/button';
import { InputOTP } from '@heroui/react/input-otp';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { gateway } from '../api/gateway';
import { SAMPLE_TX_CODE } from '../api/mock';
import { CredentialCard } from '../components/credential-card';
import { ActionBar, ButtonLink, LabelLine, LoadState, Outcome, PageTitle, Panel, useLoad } from '../components/ui';
import { useI18n } from '../i18n';

export function Component() {
  const { t, localized } = useI18n();
  const uri = useSearchParams()[0].get('uri') ?? '';
  const { data: offer, failed, retry } = useLoad(() => gateway.resolveOffer(uri));
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<'codeMissing' | 'codeError'>();
  const codeInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<{ id: string } | 'declined'>();

  if (!offer) return <LoadState failed={failed} retry={retry} />;

  const [configurationId] = offer.credentialOfferPayload.credential_configuration_ids;
  const metadata = offer.offeredCredentialConfigurations[configurationId].credential_metadata;
  const issuer = localized(offer.metadata.credentialIssuer.display);
  const name = localized(metadata.display);
  const txCode = offer.credentialOfferPayload.grants['urn:ietf:params:oauth:grant-type:pre-authorized_code']?.tx_code;

  if (outcome === 'declined') {
    return <Outcome action={<ButtonLink to="/">{t('done')}</ButtonLink>} title={t('declinedOffer')} />;
  }
  if (outcome) {
    return (
      <Outcome
        action={<ButtonLink to={`/credentials/${outcome.id}`}>{t('view')}</ButtonLink>}
        title={t('accepted', { name })}
      />
    );
  }

  const accept = async () => {
    if (txCode && code.length < txCode.length) {
      setProblem('codeMissing');
      codeInput.current?.focus();
      return;
    }
    setBusy(true);
    setProblem(undefined);
    try {
      const [record] = await gateway.requestCredential({
        credentialOfferUri: uri,
        credentialsToRequest: [configurationId],
        txCode: txCode ? code : undefined
      });
      setOutcome(record);
    } catch {
      setProblem('codeError');
      setCode('');
      codeInput.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel task>
      <div className="space-y-8">
        <div className="space-y-3">
          <LabelLine>{t('offerLabel')}</LabelLine>
          <PageTitle>{t('offerTitle')}</PageTitle>
          <p className="text-soft">{t('offerBody', { issuer })}</p>
        </div>
        <div className="max-w-sm">
          <CredentialCard credential={{ kind: configurationId, issuerName: issuer, metadata }} offered />
        </div>
        <section className="space-y-3">
          <h2>{t('offerContains')}</h2>
          <ul className="group-box">
            {metadata.claims.map(({ path, display }) => (
              <li className="py-3" key={path.join('.')}>
                {localized(display)}
              </li>
            ))}
          </ul>
        </section>
        {txCode && (
          <section className="space-y-3">
            <h2 id="code-label">{t('code', { issuer })}</h2>
            <p className="text-soft" id="code-hint">
              {t('codeHint', { n: txCode.length, sample: SAMPLE_TX_CODE })}
            </p>
            <InputOTP
              aria-describedby={problem ? 'code-error' : 'code-hint'}
              aria-labelledby="code-label"
              isInvalid={Boolean(problem)}
              maxLength={txCode.length}
              onChange={setCode}
              ref={codeInput}
              value={code}
            >
              <InputOTP.Group>
                {Array.from({ length: txCode.length }, (_, index) => (
                  <InputOTP.Slot index={index} key={index} />
                ))}
              </InputOTP.Group>
            </InputOTP>
            <p className="text-bad" id="code-error" role="alert">
              {problem && t(problem, { n: txCode.length })}
            </p>
          </section>
        )}
        <ActionBar>
          <div className="flex flex-wrap gap-3">
            <Button className="flex-[2] basis-40" isPending={busy} onPress={accept}>
              {t('accept')}
            </Button>
            <Button className="flex-1 basis-24" onPress={() => setOutcome('declined')} variant="tertiary">
              {t('decline')}
            </Button>
          </div>
        </ActionBar>
      </div>
    </Panel>
  );
}
