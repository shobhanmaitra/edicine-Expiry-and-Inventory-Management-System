const test = require('node:test');
const assert = require('node:assert');
const { allocate } = require('../src/utils/fefo');
const { buildAlerts } = require('../src/utils/alerts');

const now = new Date('2026-12-13');
const day = (n) => new Date(now.getTime() + n * 86400000);
const batches = [
  { batchNo: 'LATE', expiryDate: day(200), quantity: 10 },
  { batchNo: 'SOON', expiryDate: day(20), quantity: 5 },
  { batchNo: 'OLD', expiryDate: day(-5), quantity: 50 },
];

test('FEFO uses earliest-expiring batch first and skips expired', () => {
  const { allocations, shortfall } = allocate(batches, 8, now);
  assert.deepStrictEqual(allocations.map((a) => [a.batch.batchNo, a.quantity]), [['SOON', 5], ['LATE', 3]]);
  assert.strictEqual(shortfall, 0);
});

test('FEFO reports shortfall when unexpired stock is not enough', () => {
  assert.strictEqual(allocate(batches, 20, now).shortfall, 5);
});

test('alerts classify expired, expiring and low stock', () => {
  const meds = [{ _id: 1, name: 'Paracetamol', reorderLevel: 20, batches }];
  const r = buildAlerts(meds, now, 90);
  assert.strictEqual(r.expired[0].batchNo, 'OLD');
  assert.strictEqual(r.expiring[0].batchNo, 'SOON');
  assert.strictEqual(r.lowStock[0].stock, 15);
});
