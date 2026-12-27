# Sovio design tokens

One source for the colours, type, spacing, corner radii and shadows of the web and mobile wallets. Component code is not shared: web uses HeroUI and mobile uses HeroUI Native, which are separate libraries.

Edit `tokens.mjs`, then run `pnpm tokens` in `web/` (or `node build.mjs` here). Commit `generated/` with it. `pnpm build` fails if the two do not match.

| Generated file | For |
|---|---|
| `web.css` | Any website. CSS variables named `--sovio-*`, with dark, Hindi and Tamil values |
| `heroui-native.css` | HeroUI Native's own variables, light and dark, for the mobile `global.css` |
| `native.js`, `native.d.ts` | Plain values for React Native styles and the mobile `theme.ts` |

The build refuses to write anything if text would fail 4.5:1 contrast, a control outline would fail 3:1, or a name exists in only one theme.

**Only navy, yellow and the wordmark are real brand values.** Everything else is a placeholder until brand sign-off.

## Using it in the mobile wallet

In use on the mobile branch `spike-heroui-native`, which is not merged. The package is unpublished, so that branch holds a copy of `generated/` in `app/heroui/design-tokens/`. **After a token change, copy the folder across again.** Nothing checks that the two match.

```css
/* global.css, after the HeroUI Native styles. Replaces the accent block. */
@import 'heroui-native/styles';
@import '@sovio/design-tokens/heroui-native.css';
```

```ts
import { boxShadow, card, color, textStyles } from '@sovio/design-tokens/native';

const { width } = useWindowDimensions();
const text = textStyles('latin', width);
const styles = { title: { ...text.title, color: color.light.ink }, panel: { boxShadow: boxShadow.light.panel } };
```

- **Hindi and Tamil:** use `textStyles('indic', width)`. Its taller lines stop marks being cut off.
- **Gradients:** `card.light.identity.backgroundImage` works with React Native's `experimental_backgroundImage`. For other gradient components, use `colors` and `card.angle`.
- **Font:** the tokens set no font on mobile. Anek has to be bundled there first.
- **Outlines on the page:** `controlLine` has 3:1 contrast on panels and groups, but only 2.97:1 directly on the light page. Put controls on a panel, or give them a white fill.
- **Dark mode:** the app outside the HeroUI screens has none, so pin HeroUI to light until it does.

## Rules that values cannot carry

- Navy is the action colour. Yellow only marks something that needs the holder, and is never text or a button. On mobile, yellow is left only on the camera shutter.
- Buttons use `radius.control` (14 px), like inputs, and are never pills. The user chose this for both apps on 28 December 2026.
- Credential cards are the only strong colour on a screen.
- The web page's `theme-color` in `web/index.html` repeats the two `page` colours. Change them together.
