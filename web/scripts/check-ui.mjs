/**
 * Drives the production build in the installed Chrome (headless, throwaway profile).
 *   pnpm build && pnpm preview &   then   pnpm check:ui [matrix|nav|flows]
 * matrix: every screen x phone/desktop x light/dark in English, plus Hindi and Tamil. Runs axe, looks
 *         for sideways overflow and saves screenshots to .checks/.
 * nav:    the phone navigation never covers a card, at 360 and 390 px with 1, 4 and 12 cards.
 * flows:  the three tasks with the keyboard only, the disclosure payload, dialog focus, and formats.
 */
import { mkdirSync } from 'node:fs';
import { AxeBuilder } from '@axe-core/playwright';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL ?? 'http://localhost:4173';
const mode = process.argv[2];
const OFFER = `/offer?uri=${encodeURIComponent('openid-credential-offer://?sample')}`;
const REQUEST = `/request?uri=${encodeURIComponent('openid4vp://?sample')}`;
const SCREENS = {
  credentials: '/',
  'one-card': '/?cards=1',
  'twelve-cards': '/?cards=12',
  detail: '/credentials/cred-identity',
  add: '/add',
  offer: OFFER,
  request: REQUEST,
  activity: '/activity',
  settings: '/settings'
};
const SIZES = { phone: { width: 360, height: 780 }, desktop: { width: 1280, height: 860 } };
const failures = [];
const expect = (ok, message) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${message}`);
  if (!ok) failures.push(message);
};

mkdirSync('.checks', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });

async function open({ size = 'desktop', width, theme = 'light', language = 'en' }) {
  const context = await browser.newContext({
    viewport: { ...SIZES[size], ...(width && { width }) },
    hasTouch: size === 'phone',
    reducedMotion: 'reduce',
    timezoneId: 'Asia/Kolkata'
  });
  await context.addInitScript(
    ([theme, language]) => {
      localStorage.setItem('sovio.theme', theme);
      localStorage.setItem('sovio.language', language);
    },
    [theme, language]
  );
  context.setDefaultTimeout(6000);
  const page = await context.newPage();
  page.on('pageerror', (error) => expect(false, `page error: ${error.message}`));
  page.on('console', (message) => message.type() === 'error' && expect(false, `console error: ${message.text()}`));
  return page;
}

async function visit(page, path) {
  await page.goto(BASE + path);
  await page.locator('h1').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function audit(page, name) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const problems = violations.map(({ id, nodes }) => `${id} x${nodes.length} ${nodes[0].target} ${nodes[0].any[0]?.message ?? ''}`);
  const overflow = await page.evaluate(() => {
    const limit = document.documentElement.clientWidth;
    const wide = document.documentElement.scrollWidth > limit ? ['page scrolls sideways'] : [];
    const clipped = [...document.querySelectorAll('main *, nav *')]
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 1 && getComputedStyle(e).overflowX !== 'visible')
      .map((e) => `clipped: ${e.tagName}.${String(e.className).slice(0, 50)}`);
    return [...wide, ...clipped];
  });
  const dialogOpen = (await page.getByRole('alertdialog').count()) > 0; // It covers the cards on purpose.
  const cards = dialogOpen ? [] : await page.evaluate(cardProblems);
  expect(
    !problems.length && !overflow.length && !cards.length,
    `${name} ${[...problems, ...overflow, ...cards].join(' | ')}`
  );
}

/**
 * What axe cannot judge about the cards. Runs in the page.
 * Contrast: axe skips text on gradients, so this takes the worst of 21 samples along each one.
 * Cover: every line of text on a card must be on top where it is drawn, not under the next card.
 */
function cardProblems() {
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const colours = (css) => [...css.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)].map((m) => m.slice(1, 4).map(Number));
  const problems = [];
  for (const card of document.querySelectorAll('[data-card]')) {
    const [from, to] = colours(getComputedStyle(card).backgroundImage);
    const samples = Array.from({ length: 21 }, (_, i) => from.map((v, c) => v + ((to[c] - v) * i) / 20));
    for (const text of card.querySelectorAll('p')) {
      const style = getComputedStyle(text);
      const [ink] = colours(style.color);
      const own = colours(style.backgroundColor);
      const behind = style.backgroundColor === 'rgba(0, 0, 0, 0)' ? samples : own;
      const ratio = Math.min(
        ...behind.map((sample) => {
          const [a, b] = [luminance(ink), luminance(sample)].sort((x, y) => y - x);
          return (a + 0.05) / (b + 0.05);
        })
      );
      const name = `${card.dataset.card} "${text.textContent}"`;
      if (!(ratio >= 4.5)) problems.push(`card contrast ${ratio.toFixed(2)}: ${name}`);
      text.scrollIntoView({ block: 'center', behavior: 'instant' });
      const box = text.getBoundingClientRect();
      for (const y of [box.top + 2, box.bottom - 2]) {
        if (!card.contains(document.elementFromPoint(box.left + 4, y))) problems.push(`card text covered: ${name}`);
      }
    }
  }
  scrollTo({ top: 0, behavior: 'instant' });
  return problems;
}

async function matrix() {
  const runs = [];
  for (const size of Object.keys(SIZES)) {
    for (const theme of ['light', 'dark']) runs.push({ size, theme, language: 'en' });
    for (const language of ['hi', 'ta']) runs.push({ size, theme: 'light', language });
  }
  const work = async () => {
    for (let run = runs.shift(); run; run = runs.shift()) {
      const page = await open(run);
      for (const [name, path] of Object.entries(SCREENS)) {
        const id = `${name}-${run.size}-${run.theme}-${run.language}`;
        await visit(page, path);
        await audit(page, id);
        await page.screenshot({ path: `.checks/${id}.png`, fullPage: true });
      }
      await page.context().close();
    }
  };
  await Promise.all([work(), work(), work()]);
}

/**
 * The phone navigation may only be a solid bar along the bottom edge. Runs in the page, at the current scroll.
 * A card may run past the bar and be scrolled to, but nothing may float over its title, issuer or status.
 */
function navProblems() {
  const nav = document.querySelector('nav');
  const bar = nav.getBoundingClientRect();
  const problems = [];
  if (bar.left > 0 || bar.right < innerWidth || Math.abs(bar.bottom - innerHeight) > 1) problems.push('nav is not docked to the bottom edge');
  if (!/^rgb\(/.test(getComputedStyle(nav).backgroundColor)) problems.push('nav is see-through');
  for (const text of document.querySelectorAll('[data-card] p')) {
    const range = document.createRange();
    range.selectNodeContents(text);
    for (const line of range.getClientRects()) {
      for (const x of [line.left + 2, (line.left + line.right) / 2, line.right - 2]) {
        for (const y of [line.top + 2, line.bottom - 2]) {
          if (y < 0 || y >= bar.top - 1) continue; // Off screen, or scrolled behind the bar
          if (!text.closest('[data-card]').contains(document.elementFromPoint(x, y))) problems.push(`"${text.textContent}" is covered`);
        }
      }
    }
  }
  return [...new Set(problems)];
}

/** At the end of the page, everything in main has to sit above the bar. */
async function endProblems(page) {
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  return page.evaluate(() => {
    const top = document.querySelector('nav').getBoundingClientRect().top;
    const low = [...document.querySelectorAll('main, main *')].filter(
      (e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().bottom > top + 1
    );
    return low.length ? [`${low.length} elements end behind the nav`] : [];
  });
}

async function nav() {
  const runs = [];
  for (const width of [360, 390]) {
    for (const [theme, language] of [['light', 'en'], ['dark', 'en'], ['light', 'hi'], ['light', 'ta']]) runs.push({ size: 'phone', width, theme, language });
  }
  const work = async () => {
    for (let run = runs.shift(); run; run = runs.shift()) {
      const page = await open(run);
      const id = `${run.width}-${run.theme}-${run.language}`;
      for (const cards of [1, 4, 12]) {
        await visit(page, `/?cards=${cards}`);
        const count = await page.locator('[data-card]').count();
        const problems = count === cards ? [] : [`shows ${count} cards`];
        const height = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        for (let top = 0; top <= height; top += 60) {
          await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), top);
          problems.push(...(await page.evaluate(navProblems)));
        }
        problems.push(...(await endProblems(page)));
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        let focused = 0;
        for (let press = 0; press < 40 && focused < cards; press++) {
          await page.keyboard.press('Tab');
          const hidden = await page.evaluate(() => {
            const card = document.activeElement.querySelector('[data-card]');
            if (!card) return null;
            return document.activeElement.getBoundingClientRect().bottom > document.querySelector('nav').getBoundingClientRect().top;
          });
          if (hidden === null) continue;
          focused++;
          if (hidden) problems.push(`focused card ${focused} is behind the nav`);
        }
        if (focused !== cards) problems.push(`Tab reached ${focused} cards`);
        expect(!problems.length, `nav: ${cards} cards ${id} ${[...new Set(problems)].join(' | ')}`);
      }
      for (const name of ['detail', 'add', 'activity', 'settings']) {
        await visit(page, SCREENS[name]);
        const problems = [...(await page.evaluate(navProblems)), ...(await endProblems(page))];
        expect(!problems.length, `nav: ${name} ${id} ${problems.join(' | ')}`);
      }
      for (const name of ['offer', 'request']) {
        await visit(page, SCREENS[name]);
        expect(!(await page.locator('nav').isVisible()), `nav: hidden on ${name} ${id}`);
      }
      await page.context().close();
    }
  };
  await Promise.all([work(), work(), work()]);
}

/** Presses Tab until the focused element matches, as a keyboard user would. */
async function tabTo(page, name) {
  for (let presses = 1; presses <= 40; presses++) {
    await page.keyboard.press('Tab');
    const found = await page.evaluate((name) => {
      const element = document.activeElement;
      const label = [element.getAttribute('aria-label'), element.textContent, element.closest('label')?.textContent].join(' ');
      return label.includes(name);
    }, name);
    if (found) return presses;
  }
  throw new Error(`Tab never reached "${name}"`);
}

async function shareFlow() {
  const page = await open({ size: 'phone' });
  await visit(page, REQUEST);
  expect(await page.evaluate(() => document.activeElement.tagName === 'H1'), 'share: focus starts on the heading');
  await tabTo(page, 'District');
  await page.keyboard.press('Space');
  expect(await page.getByRole('switch', { name: /District/ }).isChecked(), 'share: Space turns the switch on');
  await audit(page, 'share: axe with an optional detail on');
  const focusVisible = await page.evaluate(() => {
    const box = document.activeElement.getBoundingClientRect();
    const bar = [...document.querySelectorAll('.sticky')].at(-1).getBoundingClientRect();
    return box.bottom <= bar.top;
  });
  expect(focusVisible, 'share: focused switch is not hidden behind the action bar');
  await tabTo(page, 'Share 3 details');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: /Shared with/ }).waitFor();
  await page.waitForTimeout(150); // React Aria's first announcement comes 100ms late
  expect((await page.locator('[data-live-announcer] [role=img]').count()) === 0, 'share: no empty announcement is left behind');
  const sent = await page.evaluate(() => globalThis.__lastShare.disclosedClaims.identity);
  expect(JSON.stringify(sent) === '["full_name","age_over_18","district"]', `share: payload is ${JSON.stringify(sent)}`);
  await audit(page, 'share: axe on the result');
  await visit(page, REQUEST);
  await tabTo(page, 'Decline');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Nothing was shared' }).waitFor();
  expect((await page.evaluate(() => globalThis.__lastShare)) === undefined, 'share: Decline sends nothing');
  await page.context().close();
}

async function offerFlow() {
  const page = await open({});
  await visit(page, OFFER);
  await tabTo(page, 'Add to wallet');
  await page.keyboard.press('Enter');
  await page.getByText('Enter the 6-digit code first').waitFor();
  expect(await page.getByRole('textbox').evaluate((e) => e === document.activeElement), 'offer: Add without a code explains and moves to the code');
  await page.keyboard.type('000000');
  await tabTo(page, 'Add to wallet');
  await page.keyboard.press('Enter');
  await page.getByText('That code did not match').waitFor();
  expect((await page.getByRole('textbox').inputValue()) === '', 'offer: a wrong code is cleared and explained');
  await audit(page, 'offer: axe with the error showing');
  await page.keyboard.type('123456'); // focus is already back in the field
  await tabTo(page, 'Add to wallet');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: /is in your wallet/ }).waitFor();
  await tabTo(page, 'View credential');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Health cover', exact: true, level: 1 }).waitFor();
  expect(await page.getByText('₹10,00,000').isVisible(), 'formats: ₹10,00,000 uses lakh grouping');
  await page.context().close();
}

async function detailFlow() {
  const page = await open({});
  await visit(page, '/credentials/cred-work');
  expect(await page.getByText('₹12,34,567').isVisible(), 'formats: ₹12,34,567 uses lakh grouping');
  expect(await page.getByText('1 Apr 2021').isVisible(), 'formats: plain date is 1 Apr 2021');
  await tabTo(page, 'Technical details');
  await page.keyboard.press('Enter');
  expect(await page.getByText('https://employer.example').isVisible(), 'detail: Enter opens technical details');
  await tabTo(page, 'Remove credential');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('alertdialog');
  await dialog.waitFor();
  await page.waitForTimeout(400);
  await audit(page, 'detail: axe with the dialog open');
  await page.screenshot({ path: '.checks/dialog.png' });
  for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
  expect(await dialog.evaluate((d) => d.contains(document.activeElement)), 'dialog: Tab stays inside');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  expect(
    // Focus comes back a frame or so after the dialog leaves the page.
    await page
      .waitForFunction(() => document.activeElement.textContent === 'Remove credential', null, { timeout: 1000 })
      .then(() => true, () => false),
    'dialog: Escape returns focus to the button'
  );
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', { name: 'Remove credential' }).click();
  await page.waitForURL(`${BASE}/`);
  await page.locator('h1').waitFor();
  expect((await page.getByText('Employment record').count()) === 0, 'detail: a removed credential is gone from the list');
  await page.context().close();
}

async function stackFlow() {
  const page = await open({ size: 'phone' });
  await visit(page, '/?cards=12');
  const titles = await page.locator('[data-card] p:first-child').evaluateAll((all) => all.map((p) => p.textContent));
  await tabTo(page, titles[0]);
  const reached = [];
  for (let n = 0; n < 12; n++) {
    reached.push(
      await page.evaluate(() => {
        const title = document.activeElement.querySelector('[data-card] p');
        const box = title?.getBoundingClientRect();
        const inView = box && document.activeElement.contains(document.elementFromPoint(box.left + 4, box.top + 6));
        return inView ? title.textContent : 'hidden';
      })
    );
    await page.keyboard.press('Tab');
  }
  const wanted = titles.filter((title) => !/^(Expired)$/.test(title));
  expect(wanted.length === 12 && reached.join() === wanted.join(), `stack: Tab visits 12 cards in order, each title in view (${reached.length})`);
  const link = page.getByRole('link', { name: /Driving licence.*Demo Transport Office.*Expired/ });
  expect((await link.count()) === 1, 'stack: the expired mark is part of the card name');
  await link.click();
  await page.getByRole('heading', { name: 'Driving licence', level: 1 }).waitFor();
  expect(true, 'stack: a covered card opens when its visible part is tapped');
  await page.context().close();
}

/** HeroUI defaults that src/styles.css corrects. A HeroUI upgrade must not bring them back. */
async function heroUiFlow() {
  const page = await open({});
  await visit(page, REQUEST);
  const contrast = await page.evaluate(() => {
    const rgb = (css) => css.match(/\d+/g).slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    const luminance = (css) => rgb(css).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const track = document.querySelector('.switch__control');
    const line = luminance(getComputedStyle(track).boxShadow.match(/rgb\([^)]+\)/)[0]);
    const behind = luminance(getComputedStyle(track.closest('.group-box')).backgroundColor);
    return (Math.max(line, behind) + 0.05) / (Math.min(line, behind) + 0.05);
  });
  expect(contrast >= 3, `heroui: the outline of an off switch has ${contrast.toFixed(1)}:1 contrast`);
  await page.context().close();
  for (const language of ['hi', 'ta']) {
    const page = await open({ size: 'phone', language });
    const tight = [];
    const buttons = [];
    for (const path of ['/', '/credentials/cred-identity', '/add', OFFER, REQUEST, '/activity', '/settings']) {
      await visit(page, path);
      buttons.push(...(await page.locator('.button').evaluateAll((all) => all.map((b) => [b.offsetHeight, getComputedStyle(b).whiteSpace]))));
      tight.push(
        ...(await page.evaluate(() =>
          [...document.querySelectorAll('main *')]
            .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && /[\u0900-\u097f\u0b80-\u0bff]/.test(n.data)))
            .filter((e) => e.checkVisibility() && parseFloat(getComputedStyle(e).lineHeight) / parseFloat(getComputedStyle(e).fontSize) < 1.4)
            .map((e) => `${e.tagName} "${e.textContent.slice(0, 20)}"`)
        ))
      );
    }
    expect(!tight.length, `heroui: ${language} text has room for its marks ${tight.join(', ')}`);
    expect(buttons.every(([height, wrap]) => height >= 44 && wrap === 'normal'), `heroui: ${language} buttons are 44px or taller and may wrap (${buttons.length})`);
    await page.context().close();
  }
}

/** iPhones get one more runtime style, while a dialog is open. The policy must allow it too. */
async function iosFlow() {
  const page = await open({ size: 'phone' });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'platform', { get: () => 'iPhone' });
    Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
  });
  await visit(page, '/credentials/cred-work');
  await page.getByRole('button', { name: 'Remove credential' }).click();
  await page.getByRole('alertdialog').waitFor();
  const applied = await page.evaluate(() => getComputedStyle(document.querySelector('main')).overscrollBehaviorY);
  expect(applied === 'contain', `csp: the iPhone scroll style is allowed (${applied})`);
  await page.context().close();
}

async function activityFlow() {
  const page = await open({});
  await visit(page, '/activity');
  const names = () => page.getByRole('rowheader').allInnerTexts();
  await page.getByRole('searchbox').fill('नमूना');
  expect((await names()).join() === 'नमूना सहकारी बैंक', 'search: Hindi text finds the Hindi row');
  await page.getByRole('searchbox').fill('மாதிரி');
  expect((await names()).join() === 'மாதிரி நூலகம்', 'search: Tamil text finds the Tamil row');
  await page.getByRole('searchbox').fill('zzz');
  await audit(page, 'activity: axe on the empty table');
  await page.getByRole('searchbox').fill('');
  await tabTo(page, 'Demo Library'); // Tab lands on the first row; Up goes to the headers.
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  const sorted = await page.getByRole('columnheader', { name: 'Name' }).getAttribute('aria-sort');
  expect(sorted === 'ascending', `table: arrow keys and Enter sort by name (aria-sort=${sorted})`);
  await page.getByRole('tab', { name: 'Connections' }).focus();
  await page.keyboard.press('ArrowRight');
  expect(await page.getByRole('tab', { name: 'Requests' }).getAttribute('aria-selected') === 'true', 'tabs: arrow key switches tab');
  await audit(page, 'activity: axe on the second tab');
  await page.context().close();
}

/** Which font draws the text, what is downloaded for it, and typing through an input method (IME). */
async function scriptsFlow() {
  for (const [language, family] of [['en', 'Anek Latin'], ['hi', 'Anek Devanagari'], ['ta', 'Anek Tamil']]) {
    const page = await open({ language });
    const fonts = [];
    page.on('response', (response) => /woff2$/.test(response.url()) && fonts.push(response.url().split('/').at(-1).replace(/-wght.*/, '')));
    await visit(page, '/');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: 'h1' });
    const used = (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
    const drawn = used.map((font) => `${font.familyName}${font.isCustomFont ? '' : ' (system)'}`).join(', ');
    expect(used.some((font) => font.isCustomFont && font.familyName.startsWith(family)), `fonts: ${language} heading drawn by ${drawn}; downloads ${fonts.join(', ')}`);
    await page.context().close();
  }
  const page = await open({ language: 'hi' });
  await visit(page, '/activity');
  const box = page.getByRole('searchbox');
  await box.focus();
  const cdp = await page.context().newCDPSession(page);
  for (const text of ['न', 'नम', 'नमू']) await cdp.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
  await cdp.send('Input.insertText', { text: 'नमूना' });
  expect((await box.inputValue()) === 'नमूना', `ime: composed Hindi arrives once, not doubled ("${await box.inputValue()}")`);
  expect((await page.getByRole('rowheader').count()) === 1, 'ime: the table filters on the composed word');
  const clipped = await box.evaluate((e) => e.scrollHeight > e.clientHeight);
  expect(!clipped, 'ime: marks fit inside the input');
  await page.context().close();
}

const flow = async (run) => run().catch((error) => expect(false, `${run.name}: ${error.message.split('\n')[0]}`));
const started = Date.now();
if (!mode || mode === 'matrix') await matrix();
if (!mode || mode === 'nav') await nav();
if (!mode || mode === 'flows') await Promise.all([shareFlow, offerFlow, detailFlow, activityFlow, scriptsFlow, stackFlow, heroUiFlow, iosFlow].map(flow));
await browser.close();
console.log(`${failures.length} failed, ${((Date.now() - started) / 1000).toFixed(0)}s`);
process.exit(failures.length ? 1 : 0);
