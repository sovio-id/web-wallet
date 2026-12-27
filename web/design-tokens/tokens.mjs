/*
 * Sovio design tokens: the single source for the look of the web and mobile wallets.
 * Edit this file, then run `node build.mjs`. Never edit `generated/` by hand.
 *
 * The idea: a tinted page, white panels floating on it, and rich credential cards as the only strong
 * colour. Depth comes from tint and one soft shadow, not from lines.
 *
 * Navy, yellow and the wordmark come from the shipped mobile wallet (app/theme.ts).
 * Every other value was chosen for the web spike and is a PLACEHOLDER until brand sign-off.
 *
 * Sizes are in px. The web output turns text and space into rem, so they follow the browser's text size.
 */
const navy = '#002f61';

export const brand = {
  navy,
  yellow: '#ffd302' // Only for the "needs you" dot. Never for text or buttons.
};

/** Every name must exist in both themes. */
export const color = {
  light: {
    page: '#e5ebf2', // Mist: navy, heavily diluted
    surface: '#ffffff', // Panels and dialogs, on the page
    quiet: '#f1f4f8', // Groups and secondary buttons, on a panel
    raised: '#ffffff', // The selected tab, on quiet
    float: '#ffffff', // The navigation pill, and its current item
    floatCurrent: '#f1f4f8',
    ink: '#0b1d33',
    inkSoft: '#4a5b72',
    line: '#dce3eb', // Only between rows of a group
    controlLine: '#7a899e', // 3:1 on panels and quiet, for inputs and switches
    action: navy,
    onAction: '#ffffff',
    good: '#1b6e46',
    warn: '#855200',
    bad: '#b3261e',
    onBad: '#ffffff'
  },
  dark: {
    page: '#060f1b',
    surface: '#101f33',
    quiet: '#192b43',
    raised: '#2f4a6d',
    float: '#1f3553',
    floatCurrent: '#34507a',
    ink: '#eef3f9',
    inkSoft: '#a9b8cb',
    line: '#2a3f5a',
    controlLine: '#7d92ad',
    action: '#b3d2f5',
    onAction: '#06182e',
    good: '#7fd3a6',
    warn: '#f0c063',
    bad: '#ffb0a8',
    onBad: '#3b0805'
  }
};

/** Credential cards: a gradient per kind, from the top left. Dark cards are lifted to stand off a dark panel. */
export const card = {
  angle: 140,
  light: {
    identity: ['#0e4a8f', '#00244d'],
    travel: ['#14606b', '#06303b'],
    study: ['#643566', '#331638'],
    health: ['#70502f', '#3a2814'],
    other: ['#46566d', '#243142'],
    work: ['#fdf5d3', '#f0dc94']
  },
  dark: {
    identity: ['#1f62b0', '#0a3569'],
    travel: ['#19707c', '#0b414e'],
    study: ['#744078', '#45204c'],
    health: ['#80603d', '#4a351d'],
    other: ['#536580', '#303f54'],
    work: ['#fdf5d3', '#f0dc94']
  },
  ink: '#ffffff',
  workInk: '#0b1d33', // The one light card
  mark: '#ffffff', // The Expired mark, the same on every card
  markInk: '#b3261e'
};

/**
 * Text. `fluid` is [px, vw]: the size grows with the window between min and max.
 * Tracking is in em, leading is a multiple of the text size.
 */
export const type = {
  latin: {
    display: { min: 42, max: 68, fluid: [30.4, 3.2] }, // Top-level screens
    heading: { min: 32, max: 42, fluid: [28, 1.1] }, // Tasks and details
    tracking: { display: -0.035, heading: -0.025 },
    leading: { tight: 1.04, title: 1.3, body: 1.55 },
    // The small line above a heading
    label: { size: 13, tracking: 0.04, uppercase: true, monospace: true }
  },
  /*
   * Hindi and Tamil stack marks above and below the letter, so every line needs more room. They have no
   * capitals, and tight or wide tracking breaks up joined letters, so labels and headings are set plainly.
   */
  indic: {
    display: { min: 32, max: 48, fluid: [25.6, 1.9] },
    heading: { min: 26, max: 34, fluid: [23.2, 0.9] },
    tracking: { display: 0, heading: 0 },
    leading: { tight: 1.4, title: 1.5, body: 1.75 },
    label: { size: 15, tracking: 0, uppercase: false, monospace: false }
  },
  title: 20,
  body: 17,
  small: 15,
  weightDisplay: 500
};

/** Font stacks for the web. Mobile has to bundle Anek before it can use it. */
export const font = {
  text: [
    'Anek Latin Variable',
    'Anek Devanagari Variable',
    'Anek Tamil Variable',
    'Noto Sans',
    'Noto Sans Devanagari',
    'Noto Sans Tamil',
    'system-ui',
    'sans-serif'
  ],
  label: ['ui-monospace', 'SF Mono', 'Roboto Mono', 'Menlo', 'Consolas', 'monospace']
};

/** `control` is for buttons and inputs on both apps. Buttons are not pills: long Hindi and Tamil labels wrap. */
export const radius = { control: 14, group: 20, card: 24, panel: 32 };

/** Fluid like the text sizes: [min, vw, max]. Mobile uses min. */
export const space = { page: [20, 4, 48], panel: [20, 4, 56] };

/** Wide and faint. Each layer is x, y, blur, spread, [r, g, b, alpha], and optionally 'inset'. */
export const shadow = {
  light: {
    panel: [[0, 1, 2, 0, [0, 47, 97, 0.03]], [0, 28, 72, -16, [0, 47, 97, 0.16]]],
    float: [[0, 1, 3, 0, [0, 47, 97, 0.06]], [0, 12, 32, -6, [0, 47, 97, 0.2]]],
    card: [[0, -8, 22, -8, [0, 15, 35, 0.32]]] // Cast upwards, on the card behind
  },
  dark: {
    panel: [[0, 28, 72, -16, [0, 0, 0, 0.5]]],
    float: [[0, 12, 32, -6, [0, 0, 0, 0.55]], [0, 0, 0, 1, [255, 255, 255, 0.06], 'inset']],
    card: [[0, -8, 22, -8, [0, 15, 35, 0.32]]]
  }
};
