// Lets `node --test jumpcat/test/` work on Node 22, where a directory argument is resolved to its index.js.
if (!process.argv[1].endsWith('index.js')) {
  await import('./physics.test.mjs');
  await import('./plans.test.mjs');
  await import('./bot.test.mjs');
}
import './taxi.test.mjs';
