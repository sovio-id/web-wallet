import { Link } from 'react-router';
import type { WalletCredential } from '../api/gateway';
import { useI18n } from '../i18n';

const KINDS: Record<string, 'identity' | 'work' | 'travel' | 'study' | 'health'> = {
  SampleIdentity: 'identity',
  SampleEmployment: 'work',
  'example.sample.licence': 'travel',
  SampleHealthCover: 'health',
  SampleDegree: 'study'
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
export function CredentialCard({
  credential,
  offered = false,
  covered = false
}: {
  credential: Pick<WalletCredential, 'kind' | 'issuerName' | 'metadata' | 'validUntil'>;
  /** An offer does not say when the credential expires, so no validity line is shown. */
  offered?: boolean;
  /** In a stack, the next card lies over this one, so only the top part is drawn. */
  covered?: boolean;
}) {
  const { t, localized } = useI18n();
  const validity = useValidity(credential.validUntil);
  const kind = KINDS[credential.kind] ?? 'other';
  return (
    <div
      className={`flex flex-col justify-between gap-6 rounded-card px-5 pt-4.5 outline-offset-[-6px] outline-current transition-transform duration-200 group-hover:motion-safe:-translate-y-1.5 group-focus-visible:outline-2 group-focus-visible:motion-safe:-translate-y-1.5 sm:px-6 ${
        covered ? 'rounded-b-none pb-[calc(1rem+var(--stack-overlap))]' : offered ? 'min-h-36 pb-5' : 'min-h-60 pb-5'
      }`}
      data-card={kind}
      style={{
        background: `var(--sovio-card-${kind})`,
        color: kind === 'work' ? 'var(--sovio-card-work-ink)' : 'var(--sovio-card-ink)'
      }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-(length:--sovio-text-title) leading-(--sovio-leading-title) font-medium">
            {localized(credential.metadata.display)}
          </p>
          <p className="text-(length:--sovio-text-small)">{credential.issuerName}</p>
        </div>
        {validity.expired && (
          <p className="mt-0.5 shrink-0 rounded-full bg-(--sovio-card-mark) px-3 py-0.5 text-sm font-semibold text-(--sovio-card-mark-ink)">
            {t('expiredShort')}
          </p>
        )}
      </div>
      {!offered && !covered && <p className="text-(length:--sovio-text-small)">{validity.label}</p>}
    </div>
  );
}

/**
 * Cards laid over each other, in reading order. Nothing is clipped to a fixed height: each card shows its
 * whole title, issuer and expired mark however long they are, and tucks only empty space under the next.
 */
export function CardStack({ credentials }: { credentials: WalletCredential[] }) {
  return (
    <ul className="card-stack [--stack-overlap:2rem]">
      {credentials.map((credential, index) => (
        // The z-index keeps a lifted card under the one in front of it.
        <li
          className={index ? 'relative -mt-(--stack-overlap)' : 'relative'}
          key={credential.id}
          style={{ zIndex: index }}
        >
          <Link className="group block outline-none!" to={`/credentials/${credential.id}`}>
            <CredentialCard covered={index < credentials.length - 1} credential={credential} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function claimLabel(
  credential: Pick<WalletCredential, 'metadata'>,
  key: string,
  localized: ReturnType<typeof useI18n>['localized']
) {
  const claim = credential.metadata.claims.find(({ path }) => path.at(-1) === key);
  return claim ? localized(claim.display) : key;
}
