// Loads the pure logic out of index.html, so that the tests run the published code itself.
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const block = /<script id="core">([\s\S]*?)<\/script>/.exec(html);
if (!block) throw new Error('index.html has no <script id="core">');
export const Core = new Function(`${block[1]}\nreturn Core;`)();
export const cfg = Core.DEFAULTS;
