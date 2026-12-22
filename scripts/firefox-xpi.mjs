import { readFileSync, renameSync } from 'node:fs';

const { name, version } = JSON.parse(readFileSync('package.json', 'utf8'));
const base = `.output/${name}-${version}-firefox`;
renameSync(`${base}.zip`, `${base}.xpi`);
console.log(`Unsigned Firefox package: ${base}.xpi`);
