import { mockTransport } from './mock';
import type {
  AcceptWithDisclosure,
  ClaimValue,
  Claims,
  ConnectionRecord,
  CredentialMetadata,
  DecodedMdoc,
  DecodedSdJwt,
  DeleteHolderCredentialDto,
  GatewayResponse,
  MdocRecord,
  Oid4vcCredentialType,
  ProofRecord,
  RequestCredentialDto,
  ResolvedCredentialOffer,
  ResolvedProofRequest,
  SdJwtVcRecord,
  W3cCredentialRecord
} from './types';

export type Transport = (method: string, path: string, body?: unknown) => Promise<GatewayResponse<unknown>>;

/** Replace with a fetch() transport that adds the Keycloak bearer token to go live. */
const transport: Transport = mockTransport;

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  return (await transport(method, path, body)).data as T;
}

/** One shape for the screens, whatever the credential format. */
export interface WalletCredential {
  id: string;
  type: Oid4vcCredentialType;
  kind: string;
  issuerName: string;
  issuerId?: string;
  metadata: CredentialMetadata;
  claims: Claims;
  receivedAt: string;
  validUntil?: string;
}

const REGISTERED_CLAIMS = ['iss', 'vct', 'iat', 'exp', 'nbf', 'cnf', 'status'];

const base = (record: SdJwtVcRecord | MdocRecord | W3cCredentialRecord) => ({
  id: record.id,
  receivedAt: record.createdAt,
  issuerName: record.metadata.issuerName,
  metadata: record.metadata.credential
});

async function fromSdJwt(record: SdJwtVcRecord): Promise<WalletCredential> {
  const { prettyClaims } = await call<DecodedSdJwt>('POST', '/holder/decode-sdjwt', { jwt: record.compactSdJwtVc });
  const claims = Object.fromEntries(
    Object.entries(prettyClaims).filter(([key]) => !REGISTERED_CLAIMS.includes(key))
  ) as Record<string, ClaimValue>;
  return {
    ...base(record),
    type: 'sd-jwt-vc',
    kind: prettyClaims.vct,
    issuerId: prettyClaims.iss,
    claims,
    validUntil: prettyClaims.exp ? new Date(prettyClaims.exp * 1000).toISOString() : undefined
  };
}

async function fromMdoc(record: MdocRecord): Promise<WalletCredential> {
  const mdoc = await call<DecodedMdoc>('POST', '/holder/mdoc-vcs/decode', { base64Url: record.base64Url });
  return {
    ...base(record),
    type: 'mso_mdoc',
    kind: mdoc.docType,
    claims: Object.assign({}, ...Object.values(mdoc.namespace)),
    validUntil: mdoc.validityInfo.validUntil
  };
}

const fromW3c = (record: W3cCredentialRecord): WalletCredential => ({
  ...base(record),
  type: 'w3c-vc',
  kind: record.credential.type.at(-1)!,
  issuerId: record.credential.issuer,
  claims: record.credential.credentialSubject,
  validUntil: record.credential.validUntil
});

export const gateway = {
  /** Three list routes plus one decode per record: the gateway has no combined, decoded list. */
  async listCredentials(): Promise<WalletCredential[]> {
    const [sdJwts, mdocs, w3cs] = await Promise.all([
      call<SdJwtVcRecord[]>('GET', '/holder/sd-jwt-vcs'),
      call<MdocRecord[]>('GET', '/holder/mdoc-vcs'),
      call<W3cCredentialRecord[]>('GET', '/holder/w3c-vcs')
    ]);
    const all = await Promise.all([...sdJwts.map(fromSdJwt), ...mdocs.map(fromMdoc), ...w3cs.map(fromW3c)]);
    return all.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  },
  async getCredential(id: string) {
    return (await gateway.listCredentials()).find((credential) => credential.id === id);
  },
  deleteCredential: (body: DeleteHolderCredentialDto) => call<null>('DELETE', '/holder/credential', body),
  resolveOffer: (credentialOfferUri: string) =>
    call<ResolvedCredentialOffer>('POST', '/oid4vc/holder/resolve-credential-offer', { credentialOfferUri }),
  requestCredential: (body: RequestCredentialDto) =>
    call<{ id: string }[]>('POST', '/oid4vc/holder/request-credential', body),
  resolveProofRequest: (proofRequestUri: string) =>
    call<ResolvedProofRequest>('POST', '/oid4vc/holder/resolve-proof-request', { proofRequestUri }),
  acceptProofRequest: (body: AcceptWithDisclosure) =>
    call<{ status: number }>('POST', '/oid4vc/holder/accept-proof-request', body),
  listConnections: () => call<ConnectionRecord[]>('GET', '/connections'),
  listProofs: () => call<ProofRecord[]>('GET', '/proofs')
};
