/*
 * Nova — build-standalone.mjs
 * Generates nova-standalone.html: the whole app (HTML + CSS + JS) in one
 * file you can open or share. Run after editing any source file:
 *   node build-standalone.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'index.html'), 'utf8');
const css = readFileSync(join(here, 'styles.css'), 'utf8');
const brain = readFileSync(join(here, 'brain.js'), 'utf8');
const app = readFileSync(join(here, 'app.js'), 'utf8');
const v2 = readFileSync(join(here, 'v2.js'), 'utf8');
const voice = readFileSync(join(here, 'voice.js'), 'utf8');

// Escape anything that would close the inline <script> early.
const safeJs = (code) => code.replace(/<\/script>/gi, '<\\/script>');

const standalone = html
  .replace(
    '<link rel="stylesheet" href="styles.css">',
    () => '<style>\n' + css + '\n</style>'
  )
  .replace(
    '<script src="brain.js"></script>',
    () => '<script>\n' + safeJs(brain) + '\n</script>'
  )
  .replace(
    '<script src="v2.js"></script>',
    () => '<script>\n' + safeJs(v2) + '\n</script>'
  )
  .replace(
    '<script src="voice.js"></script>',
    () => '<script>\n' + safeJs(voice) + '\n</script>'
  )
  .replace(
    '<script src="app.js"></script>',
    () => '<script>\n' + safeJs(app) + '\n</script>'
  );

if (standalone.includes('src="brain.js"') || standalone.includes('src="v2.js"') || standalone.includes('src="voice.js"') || standalone.includes('src="app.js"') || standalone.includes('href="styles.css"')) {
  console.error('Build failed: external references remain.');
  process.exit(1);
}

const out = join(here, 'nova-standalone.html');
writeFileSync(out, standalone);
console.log(`Wrote ${out} (${standalone.length} bytes)`);
