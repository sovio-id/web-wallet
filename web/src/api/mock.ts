/**
 * In-memory stand-in for the api-gateway. Every person, issuer and number is invented and says so:
 * no value has the shape of an Aadhaar, PAN or licence number. State resets on reload.
 */
import type { Transport } from './gateway';
import type {
  AcceptWithDisclosure,
  ConnectionRecord,
  CredentialMetadata,
  DecodedMdoc,
  DecodedSdJwt,
  DeleteHolderCredentialDto,
  MdocRecord,
  ProofRecord,
  RequestCredentialDto,
  ResolvedCredentialOffer,
  ResolvedProofRequest,
  SdJwtVcRecord,
  W3cCredentialRecord
} from './types';

export const SAMPLE_OFFER = 'openid-credential-offer://?credential_offer_uri=https://issuer.example/offers/sample-1';
export const SAMPLE_REQUEST = 'openid4vp://?request_uri=https://verifier.example/requests/sample-1';
export const SAMPLE_TX_CODE = '123456';

const text = (en: string, hi: string, ta: string) => [
  { locale: 'en', name: en },
  { locale: 'hi', name: hi },
  { locale: 'ta', name: ta }
];

const LABELS: Record<string, [string, string, string]> = {
  full_name: ['Full name', 'पूरा नाम', 'முழுப் பெயர்'],
  birth_date: ['Date of birth', 'जन्म तिथि', 'பிறந்த தேதி'],
  age_over_18: ['Over 18', '18 वर्ष से अधिक', '18 வயதுக்கு மேல்'],
  address: ['Address', 'पता', 'முகவரி'],
  district: ['District', 'ज़िला', 'மாவட்டம்'],
  id_number: ['ID number', 'पहचान संख्या', 'அடையாள எண்'],
  mobile: ['Mobile number', 'मोबाइल नंबर', 'கைபேசி எண்'],
  employer: ['Employer', 'नियोक्ता', 'பணி வழங்குநர்'],
  job_title: ['Job title', 'पदनाम', 'பதவி'],
  annual_income: ['Yearly income', 'वार्षिक आय', 'ஆண்டு வருமானம்'],
  start_date: ['Start date', 'आरंभ तिथि', 'தொடக்கத் தேதி'],
  vehicle_class: ['Vehicle class', 'वाहन श्रेणी', 'வாகன வகை'],
  licence_number: ['Licence number', 'लाइसेंस संख्या', 'உரிம எண்'],
  degree: ['Degree', 'उपाधि', 'பட்டம்'],
  graduated_on: ['Graduated on', 'स्नातक तिथि', 'பட்டம் பெற்ற தேதி'],
  score: ['Score out of 10', '10 में से अंक', '10-க்கு மதிப்பெண்'],
  policy_number: ['Policy number', 'पॉलिसी संख्या', 'பாலிசி எண்'],
  cover_amount: ['Cover amount', 'बीमा राशि', 'காப்பீட்டுத் தொகை'],
  covered_since: ['Covered since', 'बीमा प्रारंभ', 'காப்பீடு தொடக்கம்']
};

const metadata = (name: [string, string, string], claims: string[]): CredentialMetadata => ({
  display: text(...name),
  claims: claims.map((key) => ({ path: [key], display: text(...LABELS[key]) }))
});

const identityClaims = {
  full_name: 'Asha Sample',
  birth_date: '1990-01-01',
  age_over_18: true,
  address: '12 Example Street, Sampleton',
  district: 'Sample District',
  id_number: 'SAMPLE-ID-0001',
  mobile: 'SAMPLE-MOBILE'
};
const workClaims = {
  full_name: 'Asha Sample',
  employer: 'Sample Textiles',
  job_title: 'Quality lead',
  annual_income: 1234567,
  start_date: '2021-04-01'
};
const healthClaims = {
  full_name: 'Asha Sample',
  policy_number: 'SAMPLE-POLICY-42',
  cover_amount: 1000000,
  covered_since: '2026-12-01'
};
const HEALTH_NAME: [string, string, string] = ['Health cover', 'स्वास्थ्य बीमा', 'மருத்துவக் காப்பீடு'];
const healthMetadata = metadata(HEALTH_NAME, Object.keys(healthClaims));

const seconds = (iso: string) => Date.parse(iso) / 1000;

const decoded: Record<string, DecodedSdJwt['prettyClaims']> = {
  'sample.sd-jwt.identity': {
    iss: 'https://identity.example',
    vct: 'SampleIdentity',
    iat: seconds('2026-08-14T05:00:00Z'),
    exp: seconds('2031-08-13T18:29:59Z'),
    ...identityClaims
  },
  'sample.sd-jwt.work': {
    iss: 'https://employer.example',
    vct: 'SampleEmployment',
    iat: seconds('2026-11-02T05:00:00Z'),
    ...workClaims
  },
  'sample.sd-jwt.health': {
    iss: 'https://issuer.example',
    vct: 'SampleHealthCover',
    iat: seconds('2026-12-01T05:00:00Z'),
    exp: seconds('2027-11-30T18:29:59Z'),
    ...healthClaims
  }
};

let sdJwts: SdJwtVcRecord[] = [
  {
    id: 'cred-identity',
    createdAt: '2026-08-14T05:12:00Z',
    compactSdJwtVc: 'sample.sd-jwt.identity',
    metadata: {
      issuerName: 'Example Identity Office',
      credential: metadata(['Proof of identity', 'पहचान प्रमाण', 'அடையாளச் சான்று'], Object.keys(identityClaims))
    }
  },
  {
    id: 'cred-work',
    createdAt: '2026-11-02T06:40:00Z',
    compactSdJwtVc: 'sample.sd-jwt.work',
    metadata: {
      issuerName: 'Sample Textiles',
      credential: metadata(['Employment record', 'रोज़गार प्रमाण', 'பணிச் சான்று'], Object.keys(workClaims))
    }
  }
];

const licenceClaims = {
  full_name: 'Asha Sample',
  licence_number: 'SAMPLE-DL-0007',
  vehicle_class: 'Car and scooter'
};
let mdocs: MdocRecord[] = [
  {
    id: 'cred-licence',
    createdAt: '2025-03-09T09:00:00Z',
    base64Url: 'sample-mdoc-licence',
    metadata: {
      issuerName: 'Demo Transport Office',
      credential: metadata(['Driving licence', 'ड्राइविंग लाइसेंस', 'ஓட்டுநர் உரிமம்'], Object.keys(licenceClaims))
    }
  }
];

const degreeClaims = {
  full_name: 'Asha Sample',
  degree: 'BSc Textile Design',
  graduated_on: '2012-05-20',
  score: 8.4
};
let w3cs: W3cCredentialRecord[] = [
  {
    id: 'cred-degree',
    createdAt: '2025-01-18T11:30:00Z',
    credential: {
      type: ['VerifiableCredential', 'SampleDegree'],
      issuer: 'did:web:university.example',
      validFrom: '2012-05-20T00:00:00Z',
      credentialSubject: degreeClaims
    },
    metadata: {
      issuerName: 'Example University',
      credential: metadata(['Degree certificate', 'डिग्री प्रमाणपत्र', 'பட்டச் சான்றிதழ்'], Object.keys(degreeClaims))
    }
  }
];

/** DEMO: open /?cards=1 or /?cards=12 to see the list with other amounts. */
const wanted = Number(new URLSearchParams(location.search).get('cards'));
if (wanted) {
  sdJwts = sdJwts.slice(0, Math.min(wanted, 2));
  mdocs = mdocs.slice(0, Math.max(0, wanted - 2));
  w3cs = w3cs.slice(0, Math.max(0, wanted - 3));
  for (let n = 5; n <= wanted; n++) {
    w3cs.push({
      ...structuredClone(w3cs[0]),
      id: `cred-extra-${n}`,
      createdAt: `2024-${String(17 - n).padStart(2, '0')}-10T10:00:00Z`,
      credential: { ...w3cs[0].credential, type: ['VerifiableCredential', 'SampleMembership'] },
      metadata: {
        issuerName: `Sample Community Library, Branch ${n}`,
        credential: metadata([`Library membership ${n}`, `पुस्तकालय सदस्यता ${n}`, `நூலக உறுப்பினர் சான்று ${n}`], Object.keys(degreeClaims))
      }
    });
  }
}

const offer: ResolvedCredentialOffer = {
  credentialOfferPayload: {
    credential_issuer: 'https://issuer.example',
    credential_configuration_ids: ['SampleHealthCover'],
    grants: {
      'urn:ietf:params:oauth:grant-type:pre-authorized_code': {
        'pre-authorized_code': 'sample-code',
        tx_code: { input_mode: 'numeric', length: 6 }
      }
    }
  },
  metadata: { credentialIssuer: { display: [{ locale: 'en', name: 'Sample Health Insurance' }] } },
  offeredCredentialConfigurations: {
    SampleHealthCover: { format: 'dc+sd-jwt', credential_metadata: healthMetadata }
  }
};

const claim = (id: string) => ({ id, path: [id] });
const proofRequest: ResolvedProofRequest = {
  verifier: { clientIdPrefix: 'x509_san_dns', effectiveClientId: 'verifier.example' },
  authorizationRequestPayload: {
    client_metadata: { client_name: 'Demo Scooter Rentals' },
    purpose: 'To confirm you are old enough to rent a scooter.'
  },
  dcql: {
    queryResult: {
      credentials: [
        {
          id: 'identity',
          format: 'dc+sd-jwt',
          claims: ['full_name', 'age_over_18', 'district', 'mobile'].map(claim),
          claim_sets: [
            ['full_name', 'age_over_18', 'district', 'mobile'],
            ['full_name', 'age_over_18']
          ]
        }
      ],
      credential_matches: { identity: { valid_credentials: [{ record: { id: 'cred-identity' } }] } }
    }
  }
};

const connection = (n: number, theirLabel: string, createdAt: string, state: ConnectionRecord['state'] = 'completed') => ({
  id: `connection-${n}`,
  theirLabel,
  createdAt,
  state,
  theirDid: `did:example:sample-connection-${n}`
});
const connections: ConnectionRecord[] = [
  connection(1, 'Example Identity Office', '2026-08-14T05:02:00Z'),
  connection(2, 'Sample Textiles', '2026-11-02T06:31:00Z'),
  connection(3, 'Example University', '2025-01-18T11:20:00Z'),
  connection(4, 'Demo Library', '2026-12-20T13:05:00Z', 'request-sent'),
  connection(5, 'नमूना सहकारी बैंक', '2026-10-05T04:45:00Z'),
  connection(6, 'மாதிரி நூலகம்', '2026-09-21T08:15:00Z')
];

const proof = (n: number, connectionId: string, at: string, state: ProofRecord['state']): ProofRecord => ({
  id: `proof-${n}`,
  connectionId,
  createdAt: at,
  updatedAt: at,
  state,
  role: 'prover',
  threadId: `thread-${n}`,
  protocolVersion: 'v2'
});
const proofs: ProofRecord[] = [
  proof(1, 'connection-5', '2026-12-18T10:22:00Z', 'done'),
  proof(2, 'connection-3', '2026-11-29T07:05:00Z', 'declined'),
  proof(3, 'connection-6', '2026-10-11T15:48:00Z', 'done'),
  proof(4, 'connection-2', '2026-11-03T09:10:00Z', 'done')
];

export class GatewayError extends Error {
  constructor(
    readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

function handle(route: string, body: unknown): unknown {
  switch (route) {
    case 'GET /holder/sd-jwt-vcs':
      return sdJwts;
    case 'GET /holder/mdoc-vcs':
      return mdocs;
    case 'GET /holder/w3c-vcs':
      return w3cs;
    case 'POST /holder/decode-sdjwt':
      return { prettyClaims: decoded[(body as { jwt: string }).jwt] };
    case 'POST /holder/mdoc-vcs/decode':
      return {
        docType: 'example.sample.licence',
        namespace: { 'example.sample': licenceClaims },
        validityInfo: { validFrom: '2020-06-01T00:00:00Z', validUntil: '2026-05-31T18:29:59Z' }
      } satisfies DecodedMdoc;
    case 'DELETE /holder/credential': {
      const { credentialId } = body as DeleteHolderCredentialDto;
      const keep = (record: { id: string }) => record.id !== credentialId;
      sdJwts = sdJwts.filter(keep);
      mdocs = mdocs.filter(keep);
      w3cs = w3cs.filter(keep);
      return null;
    }
    case 'POST /oid4vc/holder/resolve-credential-offer':
      return offer;
    case 'POST /oid4vc/holder/request-credential': {
      if ((body as RequestCredentialDto).txCode !== SAMPLE_TX_CODE) throw new GatewayError(400, 'invalid_tx_code');
      const record: SdJwtVcRecord = {
        id: 'cred-health',
        createdAt: new Date().toISOString(),
        compactSdJwtVc: 'sample.sd-jwt.health',
        metadata: { issuerName: 'Sample Health Insurance', credential: healthMetadata }
      };
      sdJwts = [record, ...sdJwts.filter(({ id }) => id !== record.id)];
      return [{ id: record.id }];
    }
    case 'POST /oid4vc/holder/resolve-proof-request':
      return proofRequest;
    case 'POST /oid4vc/holder/accept-proof-request':
      // Last body kept so the UI check can assert that switched-off claims never leave the page.
      (globalThis as { __lastShare?: AcceptWithDisclosure }).__lastShare = body as AcceptWithDisclosure;
      return { status: 200 };
    case 'GET /connections':
      return connections;
    case 'GET /proofs':
      return proofs;
    default:
      throw new GatewayError(404, `No mock for ${route}`);
  }
}

export const mockTransport: Transport = async (method, path, body) => {
  await new Promise((resolve) => setTimeout(resolve, 60));
  return { statusCode: method === 'POST' ? 201 : 200, message: 'mock', data: structuredClone(handle(`${method} ${path}`, body)) };
};
