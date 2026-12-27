/**
 * src/styles.css imports HeroUI's CSS one component at a time. This follows the HeroUI components used in src/,
 * and the ones they use in turn, and fails when a stylesheet is missing. It also names imports nobody needs.
 */
import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const LIBRARY = 'node_modules/@heroui/react/dist/components';
const STYLES = 'node_modules/@heroui/styles/dist/components';
const matches = (text, pattern) => [...text.matchAll(pattern)].map((match) => match[1]);

const needed = new Map(); // component -> what pulled it in
const add = (name, from) => {
  if (needed.has(name)) return;
  if (!existsSync(join(LIBRARY, name))) throw new Error(`HeroUI has no component folder "${name}" (from ${from})`);
  needed.set(name, from);
  for (const file of globSync(join(LIBRARY, name, '*.js'))) {
    const text = readFileSync(file, 'utf8');
    for (const [, names, path] of text.matchAll(/import \{([^}]+)\} from '(\.\.?\/[^']+)'/g)) {
      const target = join(dirname(file), path);
      const part = target.startsWith(`${LIBRARY}/`) && target.slice(LIBRARY.length + 1).split('/');
      if (!part || part.length < 2 || part[0] === name) continue;
      // Components also import each other's contexts, which draw nothing. Only what is rendered needs CSS.
      const drawn = names.split(',').map((item) => item.trim().split(' as ').at(-1));
      if (drawn.some((item) => !item.endsWith('Context') && new RegExp(`jsxs?\\(${item}[.,\\s]`).test(text))) add(part[0], name);
    }
  }
};
for (const file of globSync('src/**/*.{ts,tsx}')) {
  const text = readFileSync(file, 'utf8');
  for (const name of matches(text, /from '@heroui\/react\/([a-z-]+)'/g)) add(name, file);
  // The package root exports every component, so its stylesheets cannot be told apart. Hooks and types are fine.
  for (const names of matches(text, /import \{([^}]+)\} from '@heroui\/react'/g)) {
    const component = names.split(',').map((name) => name.trim()).find((name) => /^[A-Z]/.test(name));
    if (component) throw new Error(`${file}: import ${component} from '@heroui/react/<component>', not from the root`);
  }
}

const imported = new Set(matches(readFileSync('src/styles.css', 'utf8'), /^@import '@heroui\/styles\/components\/([a-z-]+)\.css'/gm));
const styled = [...needed.keys()].filter((name) => existsSync(join(STYLES, `${name}.css`)));
const missing = styled.filter((name) => !imported.has(name));
const unused = [...imported].filter((name) => !needed.has(name));
if (unused.length) console.warn(`src/styles.css imports CSS nothing uses: ${unused.join(', ')}`);
if (missing.length) {
  console.error('src/styles.css is missing:');
  for (const name of missing) console.error(`  @import '@heroui/styles/components/${name}.css' layer(components); /* used by ${needed.get(name)} */`);
  process.exit(1);
}
