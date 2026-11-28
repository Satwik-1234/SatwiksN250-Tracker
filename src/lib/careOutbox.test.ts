import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeOutbox, bestKnownOdometer, EMPTY_OUTBOX, pickChanged } from './careOutbox.ts';

test('mergeOutbox keeps the latest state and every distinct event', () => {
  const a = mergeOutbox(EMPTY_OUTBOX, { wash: { lastDoneDate: '2026-11-25' } }, [{ taskId: 'wash', date: '2026-11-25', odometer: 6100 }]);
  const b = mergeOutbox(a, { wash: { lastDoneDate: '2026-11-26' }, 'chain-lube': { lastDoneDate: '2026-11-26' } }, [
    { taskId: 'chain-lube', date: '2026-11-26', odometer: 6150 },
  ]);
  assert.deepEqual(b.state, { wash: { lastDoneDate: '2026-11-26' }, 'chain-lube': { lastDoneDate: '2026-11-26' } });
  assert.equal(b.events.length, 2);
});

test('mergeOutbox drops exact duplicate events (double taps, retries)', () => {
  const ev = { taskId: 'air-filter', date: '2026-11-19', odometer: 5874 };
  const a = mergeOutbox(EMPTY_OUTBOX, {}, [ev]);
  const b = mergeOutbox(a, {}, [ev, { ...ev }]);
  assert.equal(b.events.length, 1);
});

test('mergeOutbox with nothing new is still empty', () => {
  const a = mergeOutbox(EMPTY_OUTBOX, null, []);
  assert.equal(a.events.length, 0);
  assert.equal(a.state, null);
});

test('bestKnownOdometer prefers a newer typed reading, ignores nonsense', () => {
  assert.equal(bestKnownOdometer(5768, 6285), 6285); // typed today, beyond last refill
  assert.equal(bestKnownOdometer(5768, 0), 5768);
  assert.equal(bestKnownOdometer(5768, 5000), 5768); // older reading never wins
  assert.equal(bestKnownOdometer(5768, 99999), 5768); // a typo 94k km ahead is ignored
  assert.equal(bestKnownOdometer(0, 120), 120);
  assert.equal(bestKnownOdometer(5768, NaN), 5768);
});

test('mergeOutbox keeps changes per task, so one save never overwrites another task', () => {
  const a = mergeOutbox(EMPTY_OUTBOX, { wash: { lastDoneDate: '2026-11-25' } }, []);
  const b = mergeOutbox(a, { 'chain-lube': { lastDoneDate: '2026-11-26' } }, []);
  assert.deepEqual(b.state, { wash: { lastDoneDate: '2026-11-25' }, 'chain-lube': { lastDoneDate: '2026-11-26' } });
});

test('pickChanged sends only the tasks a save touched', () => {
  const full = { wash: { lastDoneDate: '2026-11-25' }, 'spark-plug': { lastDoneDate: '2026-11-12' }, 'chain-lube': { lastDoneDate: '2026-11-26' } };
  assert.deepEqual(pickChanged(full, ['chain-lube']), { 'chain-lube': { lastDoneDate: '2026-11-26' } });
  assert.deepEqual(pickChanged(full, []), {});
  assert.deepEqual(pickChanged(full, ['missing']), {});
});
