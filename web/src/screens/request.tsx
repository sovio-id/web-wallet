import { Button } from '@heroui/react/button';
import { Label } from '@heroui/react/label';
import { Switch } from '@heroui/react/switch';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { gateway } from '../api/gateway';
import { claimLabel } from '../components/credential-card';
import { ActionBar, ButtonLink, LabelLine, LoadState, Outcome, PageTitle, Panel, useLoad } from '../components/ui';
import { useI18n } from '../i18n';

async function load(uri: string) {
  const request = await gateway.resolveProofRequest(uri);
  const { credentials, credential_matches } = request.dcql.queryResult;
  const [query] = credentials;
  const credential = await gateway.getCredential(credential_matches[query.id].valid_credentials[0].record.id);
  if (!credential) throw new Error('The matching credential is not in this wallet');
  const asked = query.claims.map(({ id }) => id);
  // DCQL: a claim that some acceptable claim_set leaves out is optional.
  const required = asked.filter((id) => (query.claim_sets ?? [asked]).every((set) => set.includes(id)));
  return { request, credential, queryId: query.id, asked, required };
}

export function Component() {
  const { t, localized, claim } = useI18n();
  const uri = useSearchParams()[0].get('uri') ?? '';
  const { data, failed, retry } = useLoad(() => load(uri));
  const [chosen, setChosen] = useState<string[]>([]); // Optional details start off: sharing more is a choice.
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<'shared' | 'declined'>();

  if (!data) return <LoadState failed={failed} retry={retry} />;

  const { request, credential, queryId, asked, required } = data;
  const verifier = request.authorizationRequestPayload.client_metadata.client_name;
  const optional = asked.filter((id) => !required.includes(id));
  const unasked = Object.keys(credential.claims).filter((id) => !asked.includes(id));
  const disclosed = [...required, ...chosen];
  const label = (id: string) => claimLabel(credential, id, localized);
  const home = <ButtonLink to="/">{t('done')}</ButtonLink>;

  if (outcome === 'declined') return <Outcome action={home} title={t('declined')} />;
  if (outcome === 'shared') {
    return (
      <Outcome action={home} title={t('shared', { verifier })}>
        <div>
          <p className="text-soft">{t('sharedList')}</p>
          <ul className="mt-2 list-disc pl-5">
            {disclosed.map((id) => (
              <li key={id}>{label(id)}</li>
            ))}
          </ul>
        </div>
      </Outcome>
    );
  }

  const share = async () => {
    setBusy(true);
    await gateway.acceptProofRequest({ proofRequestUri: uri, disclosedClaims: { [queryId]: disclosed } });
    setOutcome('shared');
  };

  return (
    <Panel task>
      <div className="space-y-8">
        <div className="space-y-3">
          <LabelLine>{t('requestLabel')}</LabelLine>
          <PageTitle>{t('requestTitle', { verifier })}</PageTitle>
          <p>{request.authorizationRequestPayload.purpose}</p>
          <p className="text-(length:--sovio-text-small) text-soft">
            {t('verifiedAs', { id: request.verifier.effectiveClientId })}
            <br />
            {t('from', { name: localized(credential.metadata.display) })}
          </p>
        </div>

        <section className="space-y-3">
          <h2>{t('requiredTitle')}</h2>
          <dl className="group-box">
            {required.map((id) => (
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 py-3.5" key={id}>
                <dt className="text-soft">{label(id)}</dt>
                <dd className="font-medium">{claim(id, credential.claims[id])}</dd>
              </div>
            ))}
          </dl>
        </section>

        {optional.length > 0 && (
          <section className="space-y-3">
            <h2>{t('optionalTitle')}</h2>
            <div className="group-box">
              {optional.map((id) => (
                <Switch
                  className="w-full"
                  isSelected={chosen.includes(id)}
                  key={id}
                  onChange={(on) => setChosen((now) => (on ? [...now, id] : now.filter((other) => other !== id)))}
                  size="lg"
                >
                  <Switch.Content className="flex min-h-16 w-full flex-row-reverse justify-between py-3">
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                    <span className="min-w-0">
                      <Label className="block text-(length:--sovio-text-body) font-normal text-soft">{label(id)}</Label>
                      <span className="block text-(length:--sovio-text-body)">{claim(id, credential.claims[id])}</span>
                    </span>
                  </Switch.Content>
                </Switch>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <h2>{t('privateTitle')}</h2>
          <p className="text-soft">{unasked.map(label).join(', ')}</p>
        </section>

        <ActionBar>
          <p aria-live="polite" className="mb-3 text-(length:--sovio-text-small) text-soft">
            {t('sharingCount', { n: disclosed.length, total: Object.keys(credential.claims).length })}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button className="flex-[2] basis-40" isPending={busy} onPress={share}>
              {t('share', { n: disclosed.length })}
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
