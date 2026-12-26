/**
 * Types for the cloud-wallet part of the credebl/platform api-gateway.
 *
 * REQUEST types mirror the DTOs in apps/api-gateway/src/cloud-wallet/dtos (credebl/platform@fb799cf4)
 * and src/dtos on origin/feat/initial-project-structure. `userId` and `email` are left out on
 * purpose: the gateway sets them from the JWT and a browser must never send them.
 *
 * RESPONSE types are weaker. The gateway forwards whatever the agent returns and declares no
 * response DTO, so anything marked ASSUMED has to be checked against a live agent.
 */

export interface GatewayResponse<T> {
  statusCode: number;
  message: string;
  data: T;
}

/* ---------- requests ---------- */

export interface ResolveCredentialOfferDto {
  credentialOfferUri: string;
}

export interface RequestCredentialDto {
  credentialOfferUri: string;
  credentialsToRequest: string[];
  authorizationCode?: string;
  codeVerifier?: string;
  txCode?: string;
}

export interface ResolveProofRequestDto {
  proofRequestUri: string;
  options?: object;
}

export interface AcceptOid4vpProofRequestDto {
  proofRequestUri: string;
  options?: object;
}

/**
 * PROPOSED, not in the backend. There is no field today to leave out an optional claim: the
 * gateway DTO has none, and agent-controller's `selectedCredentials` picks whole credentials only.
 */
export interface AcceptWithDisclosure extends AcceptOid4vpProofRequestDto {
  disclosedClaims: Record<string, string[]>;
}

export interface DecodeSdJwtDto {
  jwt: string;
}

export interface DecodeMdocDto {
  base64Url: string;
}

export type Oid4vcCredentialType = 'sd-jwt-vc' | 'mso_mdoc' | 'w3c-vc';

export interface DeleteHolderCredentialDto {
  credentialType: Oid4vcCredentialType;
  credentialId: string;
}

/* ---------- responses ---------- */

export type Localized = { locale: string; name: string }[];

/** OID4VCI `credential_metadata`: display names and claim labels, per locale. */
export interface CredentialMetadata {
  display: Localized;
  claims: { path: string[]; display: Localized }[];
}

export type ClaimValue = string | number | boolean;
export type Claims = Record<string, ClaimValue>;

interface HolderRecord {
  id: string;
  createdAt: string;
  /** ASSUMED: that the agent keeps issuer display metadata on the stored record. */
  metadata: { issuerName: string; credential: CredentialMetadata };
}

export interface SdJwtVcRecord extends HolderRecord {
  compactSdJwtVc: string;
}

export interface MdocRecord extends HolderRecord {
  base64Url: string;
}

export interface W3cCredentialRecord extends HolderRecord {
  credential: {
    type: string[];
    issuer: string;
    validFrom: string;
    validUntil?: string;
    credentialSubject: Claims;
  };
}

/** Subset of Credo's SdJwtVc, which /holder/decode-sdjwt returns. */
export interface DecodedSdJwt {
  prettyClaims: { iss: string; vct: string; iat: number; exp?: number } & Record<string, ClaimValue | undefined>;
}

export interface DecodedMdoc {
  docType: string;
  namespace: Record<string, Claims>;
  validityInfo: { validFrom: string; validUntil: string };
}

/** Subset of Credo's OpenId4VciResolvedCredentialOffer. */
export interface ResolvedCredentialOffer {
  credentialOfferPayload: {
    credential_issuer: string;
    credential_configuration_ids: string[];
    grants: {
      'urn:ietf:params:oauth:grant-type:pre-authorized_code'?: {
        'pre-authorized_code': string;
        tx_code?: { input_mode: 'numeric' | 'text'; length: number };
      };
    };
  };
  metadata: { credentialIssuer: { display: Localized } };
  offeredCredentialConfigurations: Record<string, { format: string; credential_metadata: CredentialMetadata }>;
}

/** Subset of a DCQL credential query (OpenID4VP 1.0, section 6). */
export interface DcqlCredentialQuery {
  id: string;
  format: string;
  claims: { id: string; path: string[] }[];
  /** Acceptable claim combinations. A claim missing from one of them is optional. */
  claim_sets?: string[][];
}

/** Subset of Credo's OpenId4VpResolvedAuthorizationRequest. */
export interface ResolvedProofRequest {
  verifier: { clientIdPrefix: string; effectiveClientId: string };
  authorizationRequestPayload: { client_metadata: { client_name: string }; purpose: string };
  dcql: {
    queryResult: {
      credentials: DcqlCredentialQuery[];
      credential_matches: Record<string, { valid_credentials: { record: { id: string } }[] }>;
    };
  };
}

/** Subset of Credo's DIDComm ConnectionRecord. */
export interface ConnectionRecord {
  id: string;
  createdAt: string;
  state: 'invitation-received' | 'request-sent' | 'completed';
  theirLabel: string;
  alias?: string;
  theirDid: string;
}

/** IProofRequestRes in libs/common/src/interfaces/cloud-wallet.interface.ts. */
export interface ProofRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  state: 'request-received' | 'presentation-sent' | 'done' | 'declined';
  role: string;
  connectionId: string;
  threadId: string;
  protocolVersion: string;
}
