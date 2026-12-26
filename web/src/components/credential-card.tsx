import type { WalletCredential } from '../api/gateway';
import { useI18n } from '../i18n';

const TINTS: Record<string, string> = {
  SampleIdentity: 'var(--sovio-card-identity)',
  SampleEmployment: 'var(--sovio-card-work)',
  'example.sample.licence': 'var(--sovio-card-travel)',
  SampleHealthCover: 'var(--sovio-card-travel)',
  SampleDegree: 'var(--sovio-card-study)'
};

export function useValidity(validUntil?: string) {
  const { t, date } = useI18n();
  if (!validUntil) return { expired: false, label: t('noExpiry') };
  const expired = Date.parse(validUntil) < Date.now();
  return { expired, label: t(expired ? 'expired' : 'validUntil', { date: date(validUntil) }) };
}

/**
 * The issuer's own background colour is ignored on purpose. Issuers can send any hex value, so we
 * could not promise readable text, and a card could be made to look like a different issuer's.
 */
export function CredentialCard({ credential, offered = false }: {
  credential: Pick<WalletCredential, 'kind' | 'issuerName' | 'metadata' | 'validUntil'>;
  /** An offer does not say when the credential expires, so no validity line is shown. */
  offered?: boolean;
}) {
  const { localized } = useI18n();
  const validity = useValidity(credential.validUntil);
  return (
    <div
      className="flex min-h-[12.5rem] flex-col justify-between gap-6 rounded-card p-5 text-ink sm:p-6"
      style={{ background: TINTS[credential.kind] ?? 'var(--sovio-quiet)' }}
    >
      <p className="text-(length:--sovio-text-small)">{credential.issuerName}</p>
      <div className="space-y-1">
        <p className="text-(length:--sovio-text-title) leading-[1.35] font-semibold">
          {localized(credential.metadata.display)}
        </p>
        {!offered && (
          <p className={`text-(length:--sovio-text-small) ${validity.expired ? 'font-semibold text-bad' : ''}`}>
            {validity.label}
          </p>
        )}
      </div>
    </div>
  );
}

export function claimLabel(credential: Pick<WalletCredential, 'metadata'>, key: string, localized: ReturnType<typeof useI18n>['localized']) {
  const claim = credential.metadata.claims.find(({ path }) => path.at(-1) === key);
  return claim ? localized(claim.display) : key;
}
