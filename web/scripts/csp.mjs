/**
 * The content security policy for the built app. No 'unsafe-inline': React Aria and InputOTP add small <style>
 * tags at runtime, and the policy allows exactly those by the hash of their text. The rules InputOTP adds to its
 * empty tag afterwards go through the CSSOM, which a policy does not restrict.
 *
 * If a library upgrade changes one of these texts, the browser blocks it and `pnpm check:ui` fails on the console
 * error. Copy the new text here.
 */
import { createHash } from 'node:crypto';

const RUNTIME_STYLES = [
  // react-aria usePress: keeps taps fast without breaking scrolling
  '@layer {\n  [data-react-aria-pressable] {\n    touch-action: pan-x pan-y pinch-zoom;\n  }\n}',
  // react-aria usePreventScroll: only on iOS, while a dialog is open
  '@layer {\n  * {\n    overscroll-behavior: contain;\n  }\n}',
  // input-otp: added empty, then filled through the CSSOM
  ''
];
const hashes = RUNTIME_STYLES.map((css) => `'sha256-${createHash('sha256').update(css).digest('base64')}'`);

export const CSP = [
  "default-src 'self'",
  `style-src 'self' ${hashes.join(' ')}`,
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'"
].join('; ');
