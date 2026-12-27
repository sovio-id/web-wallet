# Spike: HeroUI v3 for the Sovio Web Wallet

Branch `spike-heroui-v3`, 26 December 2026, with a design pass on 27 December. HeroUI 3.2.9, React 19.3, Tailwind CSS 4.3, Vite 8.4.

## Verdict: adopt

HeroUI v3 did everything these screens needed. It took the Sovio look from one small token file, passed every automated accessibility check after small fixes, and handled Hindi and Tamil once we corrected its line heights. The costs are known and modest: about 39 kB of extra JavaScript on every page, and roughly 50 lines of CSS overrides.

Adopt it with these conditions:

1. Import only the component CSS in use (done here, it cuts the CSS by about 60%, from 46.7 kB gzipped to about 21).
2. Keep all HeroUI overrides in `src/styles.css`, and run `pnpm check:ui` on every HeroUI upgrade.
3. Test with a real screen reader and on Safari, Firefox and a low-cost Android phone before release. None of that was done here.

**The larger risk is the backend, not HeroUI.** Someone can turn off an optional detail on the consent screen, but no layer of the backend can act on that choice today. See [Backend gaps](#backend-gaps).

| Credential list | Consent |
|---|---|
| ![Credential list on desktop](docs/credentials-desktop-light.png) | ![Consent on desktop](docs/consent-desktop-light.png) |
| ![Credential list on a phone](docs/credentials-phone-light.png) | ![Consent on a phone](docs/consent-phone-light.png) |

Dark versions are next to these in `docs/`, with `-dark` in the name.

## Run it

```bash
cd web && pnpm install && pnpm dev
```

Open http://localhost:5173. In the demo, the offer code is `123456`. Language and theme are under Settings. Open `/?cards=1` or `/?cards=12` to see the list with that many cards.

| Command | What it does |
|---|---|
| `pnpm build` | Token check, missing HeroUI stylesheet check, type check and production build |
| `pnpm tokens` | Regenerates the web and mobile theme files after a change to the tokens |
| `pnpm preview` | Serves the build on port 4173 with gzip and a strict content security policy |
| `pnpm check:ui` | With preview running: screenshots, axe, overflow, keyboard and script checks in installed Chrome (about 45 s) |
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

## Design

The page is a pale navy tint with white panels resting on it. Depth comes from the tint and one soft shadow, not from lines. The credential cards are the only strong colour.

- **Card stack.** Cards overlap by 2 rem and the last one shows in full. Each card's title, issuer and expired mark sit in the part that the next card never covers, and long titles wrap instead of being cut. Each card is a plain link in list order, so Tab and screen readers follow what is on screen. The lift on hover and focus is off when reduced motion is on.
- **Navigation.** A pill in the header from 640 px. On phones it is a solid bar docked to the bottom edge, and it takes up room in the page, so the page always ends above it. The first version of the design pass used a floating pill on phones, which sat on top of card titles and the expired mark until the page was scrolled. That is fixed. Cards still run past the bar and scroll, as in any list.
- **Many cards.** The stack grows with the number of cards and scrolls with the page. Twelve cards work. A wallet with fifty would need search or grouping, which was not designed.
- **Consent and offer** are one narrow panel with no card stack. On phones they also hide the navigation, so the only actions are the ones being asked about.
- **Hindi and Tamil** get smaller headings, taller lines, no letter spacing and no uppercase. The small label above a heading is monospace in English and Anek in the other two.

## Theme tokens

The tokens live in [`design-tokens/tokens.mjs`](design-tokens/README.md), which generates plain CSS for websites and a HeroUI Native theme for the mobile wallet. `src/tokens.css` only imports the web version, and `src/styles.css` maps it onto HeroUI's variables. The mobile wallet uses the mobile files on its own unmerged branch, `spike-heroui-native`.

| Group | Tokens | Light value |
|---|---|---|
| Brand | `--sovio-navy`, `-yellow` | `#002f61`, `#ffd302` |
| Page | `--sovio-page`, `-surface`, `-quiet`, `-raised` | `#e5ebf2`, white, `#f1f4f8`, white |
| Navigation | `--sovio-float`, `-float-current` | white, `#f1f4f8` |
| Text | `--sovio-ink`, `-ink-soft` | `#0b1d33`, `#4a5b72` |
| Lines | `--sovio-line`, `-control-line` | `#dce3eb`, `#7a899e` |
| Action | `--sovio-action`, `-on-action` | navy, white |
| Status | `--sovio-good`, `-warn`, `-bad`, `-on-bad` | `#1b6e46`, `#855200`, `#b3261e`, white |
| Cards | `--sovio-card-identity`, `-travel`, `-study`, `-health`, `-other`, `-work`, with `-card-ink`, `-work-ink`, `-card-mark`, `-mark-ink` | gradients: navy, teal, plum, umber, slate, and pale straw with dark text |
| Type | `--sovio-font`, `-text-display`, `-text-heading`, `-text-title`, `-text-body`, `-text-small`, `-weight-display`, `-tracking-*`, `-leading-*` | Anek; 42 to 68, 32 to 42, 20, 17 and 15 px |
| Label | `--sovio-label-font`, `-size`, `-case`, `-tracking` | system monospace, 13 px, uppercase |
| Shape | `--sovio-radius-control`, `-group`, `-card`, `-panel` | 14, 20, 24 and 32 px |
| Shadow | `--sovio-shadow-panel`, `-float`, `-card` | wide and faint, tinted navy |
| Space | `--sovio-space-page`, `-panel` | 20 to 48 px, 20 to 56 px |

Every colour that needs one has a dark value.

- **Brand status.** Navy, yellow and the wordmark come from the shipped mobile wallet (`app/theme.ts`, `sovioWhiteLogo.png`). I found no brand guide, so **every other value is a placeholder** until brand sign-off.
- **Yellow has one job:** the dot marking something that needs the holder, echoing the dot in the wordmark. It is never text or a button, because it fails contrast on white.
- **Typeface.** Anek, by the Indian foundry Ek Type, is drawn as one family across Latin, Devanagari, Tamil and other Indian scripts. It is open source (SIL OFL) and self-hosted, so no request goes to a font CDN.

## Measurements

Chrome on an Apple Mac, production build, gzip, strict content security policy.

### Accessibility and keyboard

- **axe:** no violations in 72 page checks (7 screens, plus the list with 1 and 12 cards, at 360 px and 1280 px, in English light and dark, and in Hindi and Tamil light) and none in 6 further states such as the open dialog, the error and the empty table. Nothing is excluded.
- **Card contrast:** axe cannot judge text on a gradient, so the script samples each gradient at 21 points and requires 4.5:1 at the worst one. It also checks that no card covers another card's text. Both pass on all 72 pages.
- **Phone navigation:** at 360 and 390 px, with 1, 4 and 12 cards, in English light and dark, Hindi and Tamil, the script scrolls the list in 60 px steps and fails if anything floats over a card's title, issuer or status. It also checks that the bar is solid and docked, that every page ends above it, that a focused card is never behind it, and that consent and offer hide it. All 72 checks pass. The floating pill failed 56 of them.
- **Keyboard:** Tab visits 12 stacked cards in order, each with its title in view. Offer, consent, removal, table sorting, tabs and disclosure all work without a mouse. The dialog keeps focus inside, Escape closes it, and focus returns to its button. A focused switch is never hidden behind the action bar.
- **By eye:** I looked at every screen at both widths in light and dark, and at the list at 768 px, where a cramped two-column layout was fixed.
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
| Shell, on every route | 139.2 kB | |
| Credentials | 145.0 kB | 5.8 kB |
| Offer | 150.3 kB | 11.1 kB |
| Consent | 151.3 kB | 12.1 kB |
| Settings | 151.7 kB | 12.5 kB |
| Credential detail | 174.3 kB | 35.1 kB |
| Add | 180.0 kB | 40.8 kB |
| Activity (Table, Tabs, SearchField) | 211.9 kB | 72.7 kB |

React, React DOM and React Router alone are 100.2 kB in the same setup. So HeroUI, React Aria and our own shell code, strings included, add 39 kB. CSS is 20.8 kB. With the default `@import '@heroui/styles'` it was 46.7 kB, measured before the design pass. The design pass itself added 0.6 to 1.3 kB of JavaScript per route and 1.6 kB of CSS. Closing the HeroUI gaps added 0.8 kB of CSS, for ScrollShadow, and at most 0.1 kB of JavaScript.

### Lighthouse, mobile preset

| Route | Performance | LCP | Blocking time | Page weight |
|---|---|---|---|---|
| Credentials | 98 | 2.5 s | 10 ms | 220 KiB |
| Consent | 96 | 2.8 s | 10 ms | 229 KiB |
| Activity | 92 | 3.3 s | 90 ms | 592 KiB |
| Offer | 97 | 2.6 s | 0 ms | 227 KiB |
| Credential detail | 96 | 2.8 s | 20 ms | 252 KiB |
| Add | 100 | 0.9 s | 40 ms | 258 KiB |
| Settings | 100 | 0.9 s | 30 ms | 532 KiB |

Accessibility and best practices score 100 on every route, and layout shift is 0. The first three rows are medians of three runs, the rest are single runs. Lighthouse 13.9.1.

- Against the first look, consent went from 97 to 96 and activity from 93 to 92. The other five scores are unchanged.
- One of the three activity runs scored 75, with 560 ms of blocking time. It was the third run after a heavy build on the same Mac ended, so leftover load is likely but not proven.
- These scores are from before the HeroUI gaps were closed. The page weight has barely changed since.
- LCP is the weakest number. The page waits for JavaScript, then for the data. Activity is slowest because its table also shows Hindi and Tamil names, which pull in both fonts.
- SEO scores 63 by design: `robots.txt` blocks indexing of a private app.
- Simulated slow 4G with a 4x slower CPU, not a real phone. The mock answers in 60 ms per call, so a real API will be slower.

## HeroUI gaps

All eight are handled in our code. None is fixed in the libraries themselves, so each has a check that fails if an upgrade brings it back or breaks our fix.

| Gap | What we did | Checked by |
|---|---|---|
| The default import ships CSS for every component | Import per component. The build follows the components in use, and stops with the exact line to add if a stylesheet is missing. It found one we had missed: Tabs needs ScrollShadow | `pnpm build` |
| The "off" switch is almost invisible on white | Added an outline with 3:1 contrast | `check:ui` |
| Buttons are 36 px tall on desktop and never wrap | 46 px minimum height, wrapping allowed | `check:ui` |
| AlertDialog ignores Escape by default | `isKeyboardDismissDisabled={false}` where cancelling is safe | `check:ui` |
| No Hindi or Tamil line heights | Four variables per language. The new check also found our own card titles too tight, now fixed | `check:ui` |
| The Table has no phone layout | Fewer columns below 640 px | `check:ui`, for overflow only |
| React Aria and InputOTP add `<style>` tags at runtime | The policy in `scripts/csp.mjs` allows those three styles by hash and nothing else, so `'unsafe-inline'` is gone. One of them is only used on iPhones | `check:ui`, with a simulated iPhone |
| After a pending button disappears, React Aria leaves an unlabelled `role="img"` in its announcer | `TaskButton` removes the announcement together with the button. It also says "loading" now, which it did not before. axe no longer excludes anything | `check:ui` |

- **For deployment:** the real host has to send the policy from `scripts/csp.mjs`. Here only our local preview server does.
- **Private import:** `TaskButton` uses a React Aria file that is not part of its documented API. If an upgrade moves it, the type check fails.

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
- The new look with real users, or with a brand owner.
