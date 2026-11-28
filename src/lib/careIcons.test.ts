import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// .tsx can't be imported by node --test, so check the source text.
const careSrc = readFileSync(new URL('./care.ts', import.meta.url), 'utf8');
const iconSrc = readFileSync(new URL('../components/ui/CareIcons.tsx', import.meta.url), 'utf8');

const tasksBlock = careSrc.slice(careSrc.indexOf('export const CARE_TASKS'), careSrc.indexOf('];', careSrc.indexOf('export const CARE_TASKS')));
const taskIds = [...tasksBlock.matchAll(/id:\s*'([^']+)'/g)].map((m) => m[1]);
const mapBlock = iconSrc.slice(iconSrc.indexOf('export const CareIcons'));

test('every care task, the service lamp and fuel have a glyph', () => {
  assert.ok(taskIds.length >= 15, `found ${taskIds.length} care ids`);
  for (const id of [...taskIds, 'service', 'fuel']) {
    const key = /^[a-z]+$/.test(id) ? new RegExp(`\\b${id}\\s*:`) : new RegExp(`'${id}'\\s*:`);
    assert.ok(key.test(mapBlock), `missing glyph for ${id}`);
  }
});

test('glyphs are drawn on the 32-unit cluster grid', () => {
  assert.ok(!iconSrc.includes('viewBox="0 0 24 24"'), 'old 24-grid icons remain');
  assert.ok(iconSrc.includes('viewBox="0 0 32 32"'));
});
