import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lampTone, segmentsLit, lcdValue, sortForLcd, isLate } from './lcd.ts';

test('lampTone maps cluster semantics', () => {
  assert.equal(lampTone('overdue', 'care'), 'overdue');
  assert.equal(lampTone('warn', 'care'), 'soon');
  assert.equal(lampTone('fair', 'care'), 'ok');
  assert.equal(lampTone('good', 'care'), 'ok');
  assert.equal(lampTone('good', 'service'), 'info');
  assert.equal(lampTone('warn', 'service'), 'soon');
  assert.equal(lampTone('overdue', 'service'), 'overdue');
});

test('segmentsLit shows life remaining', () => {
  assert.equal(segmentsLit(0, 8, false), 8);
  assert.equal(segmentsLit(88, 8, false), 1);
  assert.equal(segmentsLit(50, 6, false), 3);
  assert.equal(segmentsLit(100, 8, false), 0);
  assert.equal(segmentsLit(40, 8, true), 0); // overdue is always empty
  assert.equal(segmentsLit(NaN, 6, false), 6); // service with no next interval
  assert.equal(segmentsLit(-20, 6, false), 6);
  assert.equal(segmentsLit(250, 6, false), 0);
});

test('lcdValue reads like the cluster', () => {
  assert.deepEqual(lcdValue(60, 'km', false), { value: '60', caption: 'KM' });
  assert.deepEqual(lcdValue(3715, 'km', false), { value: '3.7k', caption: 'KM' });
  assert.deepEqual(lcdValue(10000, 'km', false), { value: '10k', caption: 'KM' });
  assert.deepEqual(lcdValue(-120, 'km', true), { value: '120', caption: 'KM LATE' });
  assert.deepEqual(lcdValue(6, 'days', false), { value: '6d', caption: 'LEFT' });
  assert.deepEqual(lcdValue(-3, 'days', true), { value: '3d', caption: 'LATE' });
  assert.deepEqual(lcdValue(0, 'days', true), { value: 'NOW', caption: 'DUE' });
  assert.deepEqual(lcdValue(0, 'km', true), { value: 'NOW', caption: 'DUE' });
});

test('sortForLcd: overdue, then soon, then the rest; ties by progress', () => {
  const input = [
    { id: 'a', severity: 'good' as const, progress: 10 },
    { id: 'b', severity: 'overdue' as const, progress: 100 },
    { id: 'c', severity: 'warn' as const, progress: 85 },
    { id: 'd', severity: 'fair' as const, progress: 70 },
    { id: 'e', severity: 'warn' as const, progress: 95 },
  ];
  const s = sortForLcd(input);
  assert.deepEqual(s.map((x) => x.id), ['b', 'e', 'c', 'd', 'a']);
  assert.equal(input[0].id, 'a'); // input not mutated
});

test('isLate follows what is actually left, not the colour', () => {
  assert.equal(isLate(40, 'overdue'), false); // rounded progress hit 100 but 40 km remain
  assert.equal(isLate(3000, 'overdue'), false); // service overdue on days, km still left
  assert.equal(isLate(-120, 'overdue'), true);
  assert.equal(isLate(0, 'overdue'), true);
  assert.equal(isLate(0, 'warn'), false);
  assert.equal(isLate(NaN, 'overdue'), false);
});
