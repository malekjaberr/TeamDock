// Fails when the API can answer with a sentence that has no Arabic translation in serverMessages.ts.
import { readdirSync, readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

// Never shown to users: configuration and programming errors, and requests the web app cannot send.
const internal = [
  'Workspace access was not checked.', "Connection string 'Default'", 'Email:Provider is', 'The range can be at most',
  'Each notification type', 'Provide either an email or a person',
];

const list = read('frontend/src/lib/serverMessages.ts');
const known = [...list.matchAll(/^\s+\[(['"])((?:\\.|(?!\1).)*)\1,/gm)]
  .map((m) => new RegExp(`^${m[2].replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*?')}$`, 's'));

const missing = new Set();
for (const project of ['Application', 'Domain', 'Infrastructure']) {
  const dir = `src/TeamDock.${project}/`;
  for (const file of readdirSync(new URL(dir, root), { recursive: true })) {
    const path = file.replaceAll('\\', '/');
    if (!path.endsWith('.cs') || /^(obj|bin)\/|Migrations\//.test(path)) continue;
    // Every string between "Exception(" or "WithMessage(" and the end of the statement.
    for (const [call] of read(dir + path).matchAll(/(?:Exception|WithMessage)\([^;]*?"[^;]*/g)) {
      const text = call.replace(/\{(?:[^{}"]|"[^"]*")*\}/g, '5');
      for (const [, raw] of text.matchAll(/"((?:\\.|[^"\\])*)"/g)) {
        const message = raw.replaceAll('\\"', '"');
        if (!/^\S.* .*[.]$/.test(message)) continue; // names and fragments, not sentences
        if (internal.some((i) => message.startsWith(i)) || known.some((k) => k.test(message))) continue;
        missing.add(`${message}  (${path})`);
      }
    }
  }
}

if (missing.size) {
  console.error(`No Arabic translation for:\n${[...missing].join('\n')}`);
  process.exit(1);
}
console.log('Every API message has an Arabic translation.');
