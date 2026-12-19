// Fails if the production build in dist/ contains the MSW mock backend (docs/adr/0004).
// Mocks must only ship in `--mode mock` builds (dist-mock/), which are never deployed.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
// Strings that only exist in the MSW runtime and the worker script.
const markers = ['mockServiceWorker', 'MOCK_DEACTIVATE', '[MSW]'];

if (!existsSync(dist)) {
  console.error(`check-no-mocks: ${dist}/ not found, run \`npm run build\` first.`);
  process.exit(1);
}

/** @param {string} dir @returns {string[]} */
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

const offenders = files(dist)
  .filter((file) => /\.(js|html)$/.test(file))
  .filter((file) => {
    if (file.endsWith('mockServiceWorker.js')) return true;
    const source = readFileSync(file, 'utf8');
    return markers.some((marker) => source.includes(marker));
  });

if (offenders.length > 0) {
  console.error('check-no-mocks: the production build contains the mock backend:');
  for (const file of offenders) console.error(`  ${file}`);
  process.exit(1);
}
process.stdout.write(`check-no-mocks: ok, no mock backend in ${dist}/\n`);
