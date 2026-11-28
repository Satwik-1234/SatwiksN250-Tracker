import { test } from 'node:test';
import assert from 'node:assert/strict';
import { careHistoryToCsv } from './careExport.ts';

test('care history CSV has a header, labels, and newest first', () => {
  const csv = careHistoryToCsv(
    [
      { taskId: 'wash', date: '2026-11-15', odometer: 5768 },
      { taskId: 'chain-lube', date: '2026-11-26', odometer: null },
    ],
    { wash: 'Wash and clean-up', 'chain-lube': 'Chain lube' }
  );
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines[0], 'Date,Task ID,Task,Odometer (km)');
  assert.equal(lines[1], '2026-11-26,chain-lube,Chain lube,');
  assert.equal(lines[2], '2026-11-15,wash,Wash and clean-up,5768');
});

test('unknown task ids fall back to the id, commas are escaped', () => {
  const csv = careHistoryToCsv([{ taskId: 'x', date: '2026-01-01', odometer: 1 }], { x: 'Oil, filter' });
  assert.equal(csv.trim().split(/\r?\n/)[1], '2026-01-01,x,"Oil, filter",1');
  assert.equal(careHistoryToCsv([{ taskId: 'y', date: '2026-01-02', odometer: 2 }], {}).trim().split(/\r?\n/)[1], '2026-01-02,y,y,2');
});
