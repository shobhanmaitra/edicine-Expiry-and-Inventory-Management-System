const test = require('node:test');
const assert = require('node:assert');
const { allocate, allocateSequential } = require('../src/utils/fefo');
const { isExpired } = require('../src/utils/expiryDate');
const { buildAlerts } = require('../src/utils/alerts');
const Medicine = require('../src/models/Medicine');
const Sale = require('../src/models/Sale');
const { create: createSale } = require('../src/controllers/saleController');
const validateMedicineInput = require('../src/utils/medicineValidation');
const mongoose = require('mongoose');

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

test('FEFO duplicate sale lines allocate from shared remaining stock', () => {
  const stock = [{ batchNo: 'ONE', expiryDate: day(10), quantity: 5 }];
  const plans = allocateSequential(stock, [3, 2], now);
  assert.deepStrictEqual(plans.map(({ allocations, shortfall }) => [
    allocations.map(({ batch, quantity }) => [batch.batchNo, quantity]),
    shortfall,
  ]), [[[['ONE', 3]], 0], [[['ONE', 2]], 0]]);
  assert.strictEqual(stock[0].quantity, 5);
});

test('FEFO duplicate sale lines report combined shortfall', () => {
  const stock = [{ batchNo: 'ONE', expiryDate: day(10), quantity: 5 }];
  const plans = allocateSequential(stock, [3, 3], now);
  assert.deepStrictEqual(plans.map(({ shortfall }) => shortfall), [0, 1]);
});

test('sale controller shares duplicate medicine stock and saves once', async () => {
  const medicineId = new mongoose.Types.ObjectId();
  const medicine = {
    _id: medicineId,
    name: 'Paracetamol',
    price: 2,
    batches: [{ batchNo: 'ONE', expiryDate: day(10), quantity: 5 }],
    saves: 0,
    async save() { this.saves += 1; },
  };
  let lookups = 0;
  const originalFindOne = Medicine.findOne;
  const originalSaleCreate = Sale.create;
  let recordedSale;
  Medicine.findOne = async () => {
    lookups += 1;
    return medicine;
  };
  Sale.create = async (sale) => {
    recordedSale = sale;
    return sale;
  };

  try {
    const response = await invokeSaleCreate([
      { medicineId: medicineId.toString(), quantity: 3 },
      { medicineId: medicineId.toString().toUpperCase(), quantity: 2 },
    ]);
    assert.strictEqual(response.statusCode, 201);
    assert.strictEqual(lookups, 1);
    assert.strictEqual(medicine.saves, 1);
    assert.strictEqual(medicine.batches[0].quantity, 0);
    assert.deepStrictEqual(recordedSale.items.map(({ quantity }) => quantity), [3, 2]);
    assert.strictEqual(recordedSale.total, 10);
  } finally {
    Medicine.findOne = originalFindOne;
    Sale.create = originalSaleCreate;
  }
});

test('sale controller rejects duplicate lines exceeding shared stock before saving', async () => {
  const medicineId = new mongoose.Types.ObjectId();
  const medicine = {
    _id: medicineId,
    name: 'Paracetamol',
    price: 2,
    batches: [{ batchNo: 'ONE', expiryDate: day(10), quantity: 5 }],
    saves: 0,
    async save() { this.saves += 1; },
  };
  const originalFindOne = Medicine.findOne;
  const originalSaleCreate = Sale.create;
  let saleCreated = false;
  Medicine.findOne = async () => medicine;
  Sale.create = async () => {
    saleCreated = true;
  };

  try {
    await assert.rejects(
      invokeSaleCreate([
        { medicineId: medicineId.toString(), quantity: 3 },
        { medicineId: medicineId.toString(), quantity: 3 },
      ]),
      (error) => error.status === 400 && /Not enough unexpired stock/.test(error.message)
    );
    assert.strictEqual(medicine.saves, 0);
    assert.strictEqual(medicine.batches[0].quantity, 5);
    assert.strictEqual(saleCreated, false);
  } finally {
    Medicine.findOne = originalFindOne;
    Sale.create = originalSaleCreate;
  }
});

test('FEFO rejects invalid quantities and malformed batches', () => {
  for (const quantity of [0, -1, 1.5, '2', true, null]) {
    assert.throws(() => allocate(batches, quantity, now), /positive integers/);
  }
  assert.throws(() => allocate(null, 1, now), /batches must be an array/);
  assert.throws(() => allocate([null], 1, now), /Batch at index 0 must be an object/);
  assert.throws(() => allocate([{ quantity: 1, expiryDate: 'invalid' }], 1, now), /expiryDate must be a valid Date/);
});

test('expiry dates remain valid through their UTC calendar day', () => {
  const expiry = new Date('2026-12-13T00:00:00.000Z');
  assert.strictEqual(isExpired(expiry, new Date('2026-12-13T23:59:59.999Z')), false);
  assert.strictEqual(isExpired(expiry, new Date('2026-12-14T00:00:00.000Z')), true);
  assert.strictEqual(isExpired('2026-12-13', new Date('2026-12-13T23:59:59.999Z')), false);
});

test('alerts classify expired, expiring and low stock', () => {
  const meds = [{ _id: 1, name: 'Paracetamol', reorderLevel: 20, batches }];
  const r = buildAlerts(meds, now, 90);
  assert.strictEqual(r.expired[0].batchNo, 'OLD');
  assert.strictEqual(r.expiring[0].batchNo, 'SOON');
  assert.strictEqual(r.lowStock[0].stock, 15);
});

test('medicine validation rejects missing and invalid create fields with clear messages', () => {
  assert.strictEqual(validateMedicineInput({ name: ' ', price: 2 }), 'Medicine name is required');
  assert.strictEqual(validateMedicineInput({ name: 'Paracetamol' }), 'Selling price must be a non-negative number');
  assert.strictEqual(validateMedicineInput({ name: 'Paracetamol', price: '' }), 'Selling price must be a non-negative number');
  assert.strictEqual(validateMedicineInput({ name: 'Paracetamol', price: -1 }), 'Selling price must be a non-negative number');
  assert.strictEqual(validateMedicineInput({ name: 'Paracetamol', price: 2, reorderLevel: 1.5 }), 'Reorder level must be a non-negative whole number');
  assert.strictEqual(validateMedicineInput({ name: 'Paracetamol', price: 2, category: 4 }), 'Category must be text');
  assert.strictEqual(validateMedicineInput(null), 'Medicine details are required');
});

test('medicine validation accepts numeric form values and valid partial updates', () => {
  assert.strictEqual(validateMedicineInput({
    name: ' Paracetamol ',
    company: '',
    category: 'Pain relief',
    price: '2.50',
    reorderLevel: '10',
  }), null);
  assert.strictEqual(validateMedicineInput({ price: '3.25' }, { partial: true }), null);
  assert.strictEqual(validateMedicineInput({ reorderLevel: '2.5' }, { partial: true }), 'Reorder level must be a non-negative whole number');
  assert.strictEqual(validateMedicineInput({}, { partial: true }), 'Provide at least one medicine field to update');
});

function invokeSaleCreate(items) {
  return new Promise((resolve, reject) => {
    const req = { body: { items }, userId: new mongoose.Types.ObjectId() };
    const res = {
      statusCode: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ statusCode: this.statusCode, body });
      },
    };
    createSale(req, res, reject);
  });
}
