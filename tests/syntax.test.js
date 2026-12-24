import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const scripts = ['sw.js', ...readdirSync(`${root}/js`, { recursive: true }).map((f) => `js/${f}`).filter((f) => f.endsWith('.js'))];

// The screens need a browser to run, so the other tests never load them.
test('every script parses', () => {
  for (const file of scripts) {
    const { status, stderr } = spawnSync(process.execPath, ['--check', file], { cwd: root, encoding: 'utf8' });
    assert.equal(status, 0, `${file}\n${stderr}`);
  }
});
