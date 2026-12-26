# Spike: HeroUI v3 for the Sovio Web Wallet

Branch `spike-heroui-v3`, 26 December 2026. HeroUI 3.2.9, React 19.3, Tailwind CSS 4.3, Vite 8.4.

## Verdict: adopt

HeroUI v3 did everything these screens needed. It took the Sovio look from one small token file, passed every automated accessibility check after small fixes, and handled Hindi and Tamil once we corrected its line heights. The costs are known and modest: about 38 kB of extra JavaScript on every page, and roughly 40 lines of CSS overrides.

Adopt it with these conditions:

1. Import only the component CSS in use (done here, it cuts the CSS by about 60%, from 46.7 to 18.4 kB gzipped).
2. Keep all HeroUI overrides in `src/styles.css`, and run `pnpm check:ui` on every HeroUI upgrade.
3. Test with a real screen reader and on Safari, Firefox and a low-cost Android phone before release. None of that was done here.

**The larger risk is the backend, not HeroUI.** Someone can turn off an optional detail on the consent screen, but no layer of the backend can act on that choice today. See [Backend gaps](#backend-gaps).

![Credential list, consent, offer and activity screens](docs/screens.png)

## Run it

```bash
cd web && pnpm install && pnpm dev
```

Open http://localhost:5173. In the demo, the offer code is `123456`. Language and theme are under Settings.

| Command | What it does |
|---|---|
| `pnpm build` | Type check and production build |
| `pnpm preview` | Serves the build on port 4173 with gzip and a strict content security policy |
| `pnpm check:ui` | With preview running: screenshots, axe, overflow, keyboard and script checks in installed Chrome (about 20 s) |
| `pnpm check:size` | Gzipped JavaScript per route |

## What the wallet has to cover

From `docs/CONTRACT.md`, `src/dtos/` and `cloud-wallet.interface.ts` on `origin/feat/initial-project-structure`, plus the gateway controller in `credebl/platform` at `fb799cf4`. The gateway has 31 cloud-wallet routes. One (`POST /configure/base-wallet`) is for platform admins and the rest are for the wallet holder.

| Flow | Gateway routes | In this spike |
|---|---|---|
| Create a wallet | `POST /create-wallet` | No |
| See credentials | `GET /holder/sd-jwt-vcs`, `/holder/mdoc-vcs`, `/holder/w3c-vcs`; `POST /holder/decode-sdjwt`, `/holder/mdoc-vcs/decode` | Yes |
| Remove a credential | `DELETE /holder/credential` | Yes |
| Receive a credential (OID4VCI) | `POST /oid4vc/holder/resolve-credential-offer`, `/request-credential` | Yes, pre-authorised with a code |
| Receive after signing in at the issuer | `POST /oid4vc/holder/authorization-request` | No |
| Share details (OID4VP) | `POST /oid4vc/holder/resolve-proof-request`, `/accept-proof-request` | Yes |
| Connections (DIDComm) | `GET /connections`, `/connection/:id`; `POST /connections/invitation`, `/receive-invitation-url` | List only |
| DIDComm offers and proofs | `GET /credential`, `/credential/:id`, `/proofs`, `/proofs/:id`; `POST /accept-offer`, `/proofs/accept-request` | Proof history only |
| Messages | `GET` and `POST /basic-message/:connectionId` | No |
| DIDs | `GET` and `POST /did`, `POST /did/import/session`, primary DID (`GET`, `PUT`, `DELETE`) | No |

## What was built

| Screen | Route | HeroUI components |
|---|---|---|
| Credential list | `/` | Button styles, Spinner |
| Credential detail, with removal | `/credentials/:id` | Disclosure, AlertDialog, Button |
| Add from a link | `/add` | Form, TextField, Input, FieldError |
| Offer review and accept | `/offer` | InputOTP, Button |
| Consent with a switch per optional detail | `/request` | Switch, Button |
| Connections and request history | `/activity` | Table, Tabs, SearchField |
| Language and theme | `/settings` | RadioGroup |

- **Vite, not Next.js.** Every screen is behind sign-in and all data comes from a separate API, so there is nothing to render on a server or index. A static build also means personal data never passes through a second server, and it can be hosted anywhere. The trade-off: if Keycloak tokens must stay out of the browser, a small backend-for-frontend will be needed. That decision is still open.
- **Mock API.** `src/api/mock.ts` stands in for the gateway at the HTTP route level, and `src/api/gateway.ts` has one line to swap for a real `fetch`. Request types mirror the DTOs. The gateway declares no response types, so response shapes are partly **assumed**, and are marked so in `src/api/types.ts`.
- **Sample data** is invented and labelled as such. Nothing has the shape of an Aadhaar, PAN or licence number.

### Decisions on the consent screen

- Required details are listed plainly, with no switch. A switch that cannot be moved suggests a choice that does not exist.
- Optional details start **off**, so sharing more is always deliberate.
- The button says how many details will be shared, and the details nobody asked for are listed as staying private.
- "Optional" comes from the request itself: a claim missing from at least one DCQL `claim_set`.

## Theme tokens

`src/tokens.css` is plain CSS with no HeroUI or Tailwind dependency. sovio.id can import it as is, and the mobile wallet can copy the values into its `global.css`. `src/styles.css` maps the tokens onto HeroUI's variables.

| Group | Tokens | Light value |
|---|---|---|
| Brand | `--sovio-navy`, `--sovio-yellow` | `#002f61`, `#ffd302` |
| Page | `--sovio-page`, `-surface`, `-quiet`, `-raised` | white, with `#f2f5f9` as quiet |
| Text | `--sovio-ink`, `-ink-soft` | `#0d2038`, `#52637a` |
| Lines | `--sovio-line`, `-control-line` | `#dde4ec`, `#7f8ea3` |
| Action | `--sovio-action`, `-on-action` | navy, white |
| Status | `--sovio-good`, `-warn`, `-bad`, `-on-bad` | `#1b6e46`, `#855200`, `#b3261e`, white |
| Cards | `--sovio-card-identity`, `-work`, `-travel`, `-study` | four quiet tints |
| Type | `--sovio-font`, `-text-display`, `-text-title`, `-text-body`, `-text-small`, `-leading-*` | Anek; 30 to 40, 22, 17 and 15 px |
| Shape | `--sovio-radius-control`, `-radius-card` | 10 px, 18 px |
| Space | `--sovio-space-block`, `-space-page` | 40 px, 20 to 40 px |

Every colour that needs one has a dark value.

- **Brand status.** Navy, yellow and the wordmark come from the shipped mobile wallet (`app/theme.ts`, `sovioWhiteLogo.png`). I found no brand guide, so **every other value is a placeholder** until brand sign-off.
- **Yellow has one job:** the dot marking something that needs the holder, echoing the dot in the wordmark. It is never text or a button, because it fails contrast on white.
- **Typeface.** Anek, by the Indian foundry Ek Type, is drawn as one family across Latin, Devanagari, Tamil and other Indian scripts. It is open source (SIL OFL) and self-hosted, so no request goes to a font CDN.

## Measurements

Chrome on an Apple Mac, production build, gzip, strict content security policy.

### Accessibility and keyboard

- **axe:** no violations in 56 page checks (7 screens at 360 px and 1280 px, in English light and dark, and in Hindi and Tamil light) and none in 6 further states such as the open dialog, the error and the empty table. One node is excluded, see [HeroUI gaps](#heroui-gaps).
- **Keyboard:** offer, consent, removal, table sorting, tabs and disclosure all work without a mouse. The dialog keeps focus inside, Escape closes it, and focus returns to its button. A focused switch is never hidden behind the action bar.
- **Consent payload:** with District on and Mobile off, the request carries exactly `full_name`, `age_over_18` and `district`. Decline sends nothing.

### Hindi and Tamil

- **Fonts:** headings are drawn by Anek Devanagari and Anek Tamil, not a system fallback. The Indic files download only when a page contains that script: 258 kB for Devanagari, 51 kB for Tamil. The Devanagari file is large, and Settings and Activity load it even in English because they show Hindi text.
- **Line height:** Tailwind fixes `text-sm` at 20 px, which is tight for stacked marks. Four variables set under `:lang(hi)` and `:lang(ta)` fix this for every HeroUI component.
- **Label length:** Tamil labels overflowed HeroUI's non-wrapping buttons and the three-column table on phones. Buttons now wrap, and the phone table folds status under the name.
- **Input:** a composed Hindi word enters HeroUI's SearchField once and filters the table. Tamil text filters too. Composition was simulated through Chrome, not typed on a real Hindi or Tamil keyboard.
- **Translations are my drafts** and need review by native speakers.

### Numbers and dates

`Intl` with `en-IN` gives `₹12,34,567`, `₹10,00,000` and `1 Apr 2021`. HeroUI is not involved in this. Birth dates are formatted in UTC, because local time can move them by a day.

### JavaScript per route (gzip)

| Route | Total | On top of the shell |
|---|---|---|
| Shell, on every route | 138.5 kB | |
| Credentials | 143.7 kB | 5.2 kB |
| Offer | 149.0 kB | 10.5 kB |
| Consent | 150.0 kB | 11.5 kB |
| Settings | 151.0 kB | 12.6 kB |
| Credential detail | 173.0 kB | 34.5 kB |
| Add | 179.3 kB | 40.8 kB |
| Activity (Table, Tabs, SearchField) | 211.0 kB | 72.5 kB |

React, React DOM and React Router alone are 100.2 kB in the same setup. So HeroUI, React Aria and our own shell code, strings included, add 38 kB. CSS is 18.4 kB, against 46.7 kB with the default `@import '@heroui/styles'`.

### Lighthouse, mobile preset

| Route | Performance | LCP | Blocking time | Page weight |
|---|---|---|---|---|
| Credentials | 98 | 2.4 s | 0 ms | 218 KiB |
| Consent | 97 | 2.6 s | 0 ms | 226 KiB |
| Activity | 93 | 3.2 s | 20 ms | 589 KiB |
| Offer | 97 | 2.6 s | 0 ms | 224 KiB |
| Credential detail | 96 | 2.7 s | 0 ms | 249 KiB |
| Add | 100 | 0.9 s | 0 ms | 256 KiB |
| Settings | 100 | 0.9 s | 10 ms | 529 KiB |

Accessibility and best practices score 100 on every route, and layout shift is 0. The first three rows are medians of three runs, the rest are single runs. Lighthouse 13.9.1.


- LCP is the weakest number. The page waits for JavaScript, then for the data. Activity is slowest because its table also shows Hindi and Tamil names, which pull in both fonts.
- SEO scores 63 by design: `robots.txt` blocks indexing of a private app.
- Simulated slow 4G with a 4x slower CPU, not a real phone. The mock answers in 60 ms per call, so a real API will be slower.

## HeroUI gaps

| Gap | What we did |
|---|---|
| The default import ships CSS for every component | Import per component. A forgotten line means an unstyled component |
| The "off" switch is almost invisible on white | Added an outline with 3:1 contrast |
| Buttons are 36 px tall on desktop and never wrap | 46 px minimum height, wrapping allowed |
| AlertDialog ignores Escape by default | `isKeyboardDismissDisabled={false}` where cancelling is safe |
| No Hindi or Tamil line heights | Four variables per language |
| The Table has no phone layout | Fewer columns below 640 px |
| React Aria and InputOTP add `<style>` tags at runtime | Everything still works without `style-src 'unsafe-inline'`, but the browser logs errors. Hashes or a nonce are needed for a stricter policy |
| After a pending button disappears, React Aria leaves an unlabelled `role="img"` in its announcer | Excluded from axe. It is an upstream issue |

**Developer experience was good.** The first type check and build passed, props are fully typed, the parts pattern is consistent across components, and builds take under a second. The per-component docs are available as Markdown. Names are sometimes uneven (`textfield` but `search-field`), and knowing React Aria is necessary for anything beyond the defaults.

## Backend gaps

These block a real wallet whichever UI library is chosen.

1. **Per-detail consent cannot be honoured.** The gateway's `AcceptOid4vpProofRequestDto` has only `proofRequestUri` and `options`. The agent also accepts `selectedCredentials`, but that picks whole credentials, not details. The spike sends a **proposed** `disclosedClaims` field. Until the gateway, this service and the agent support it, the switches must not ship, because they would promise something untrue. The mobile spike found the same gap in its SDK.
2. **No history of OID4VP shares.** `GET /proofs` covers DIDComm only, so a holder cannot look back at what they shared.
3. **No route to decline** an offer or a request. Decline only closes the screen, and the other side is never told.
4. **No combined credential list.** The UI makes three list calls plus one decode per credential, with no paging. The agent supports paging and search, but the gateway does not pass them on.
5. **No response types** on the gateway, so the UI has to guess. Whether issuer names and claim labels are kept with a stored credential is the main open question.
6. **The extracted backend is behind.** It has 27 commands from platform `a41b7992`. Platform now also has DID key import, the primary DID routes and holder binding options.

## Not verified

- Screen readers (VoiceOver, TalkBack, NVDA). axe finds only some accessibility problems.
- Safari, Firefox and real phones. Everything ran in desktop Chrome, with phones emulated.
- Real Hindi and Tamil keyboards, and the quality of the translations.
- A live gateway or agent, Keycloak sign-in, camera QR scanning, and wallets with hundreds of credentials.
