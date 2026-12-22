import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('Firefox packaging renames only the current extension archive', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'usermods-firefox-'));
  try {
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ name: 'usermods', version: '1.2.3' }));
    const dir = join(cwd, '.output');
    mkdirSync(dir);
    const base = 'usermods-1.2.3-firefox';
    const others = ['usermods-1.2.2-firefox.zip', base + '-sources.zip', 'usermods-1.2.3-sources.zip', 'other-firefox.zip'];
    for (const name of [base + '.zip', ...others]) writeFileSync(join(dir, name), name);
    execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/firefox-xpi.mjs', import.meta.url))], { cwd });
    assert.equal(readFileSync(join(dir, base + '.xpi'), 'utf8'), base + '.zip');
    for (const name of others) assert.equal(readFileSync(join(dir, name), 'utf8'), name);
  } finally {
    rmSync(cwd, { recursive: true });
  }
});
