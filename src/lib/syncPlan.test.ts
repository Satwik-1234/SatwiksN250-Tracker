import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planSync } from './syncPlan.ts';

const key = (s: { odometer: number; type: string }) => `${s.odometer}_${s.type}`;

test('a never-synced local record (local id) is pushed', () => {
  const p = planSync([{ id: 'srv-123', odometer: 6400, type: 'wash' }], [], key, 'srv-');
  assert.deepEqual(p.push.map((x) => x.id), ['srv-123']);
  assert.equal(p.drop.length, 0);
});

test('a record already in the cloud is kept, not pushed again', () => {
  const live = [{ id: 'uuid-1', odometer: 4747, type: 'routine service' }];
  const p = planSync([{ id: 'uuid-1', odometer: 4747, type: 'routine service' }], live, key, 'srv-');
  assert.equal(p.push.length, 0);
  assert.deepEqual(p.keep.map((x) => x.id), ['uuid-1']);
});

test('a cloud record deleted elsewhere is dropped locally, never resurrected', () => {
  // Has a database id, but the database no longer has it: it was deleted on purpose.
  const live = [{ id: 'uuid-1', odometer: 4747, type: 'routine service' }];
  const p = planSync([{ id: 'c223ad4c-41f0', odometer: 5021, type: 'periodic service' }], live, key, 'srv-');
  assert.equal(p.push.length, 0);
  assert.deepEqual(p.drop.map((x) => x.id), ['c223ad4c-41f0']);
});

test('a local-id record that already exists in the cloud adopts the cloud id', () => {
  const live = [{ id: 'uuid-9', odometer: 6400, type: 'wash' }];
  const p = planSync([{ id: 'srv-9', odometer: 6400, type: 'wash' }], live, key, 'srv-');
  assert.deepEqual(p.keep.map((x) => x.id), ['uuid-9']);
  assert.equal(p.push.length, 0);
});

test('when the cloud fetch failed (null), nothing is dropped', () => {
  const p = planSync([{ id: 'uuid-1', odometer: 1, type: 'x' }], null, key, 'srv-');
  assert.equal(p.drop.length, 0);
  assert.deepEqual(p.keep.map((x) => x.id), ['uuid-1']);
});

test('an empty cloud list never drops cloud records (offline reads come back empty)', () => {
  const local = [{ id: 'uuid-1', odometer: 750, type: 'routine service' }, { id: 'srv-2', odometer: 6400, type: 'wash' }];
  const p = planSync(local, [], key, 'srv-');
  assert.equal(p.drop.length, 0);
  assert.deepEqual(p.keep.map((x) => x.id), ['uuid-1']);
  assert.deepEqual(p.push.map((x) => x.id), ['srv-2']);
});
