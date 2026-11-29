import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const renderer = fileURLToPath(new URL('../solidworks-design-partner/scripts/render-outline.mjs', import.meta.url));
const example = new URL('../solidworks-design-partner/examples/concept-outline.json', import.meta.url);

test('UTF-8 BOM input preserves parameters and renders the same preview', async t => {
  const root = await mkdtemp(join(tmpdir(), 'solidworks-outline-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const original = await readFile(example);
  const withBom = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), original]);
  const plainOutput = join(root, 'plain');
  const bomOutput = join(root, 'bom');
  for (const [name, input, output] of [['plain.json', original, plainOutput], ['bom.json', withBom, bomOutput]]) {
    const source = join(root, name);
    await writeFile(source, input);
    const result = spawnSync(process.execPath, [renderer, source, output], { encoding: 'utf8' });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(await readFile(source), input);
    assert.deepEqual(await readFile(join(output, 'parameters.json')), input);
  }
  for (const name of ['outline.svg', 'outline.html']) {
    assert.deepEqual(await readFile(join(bomOutput, name)), await readFile(join(plainOutput, name)));
  }
});
