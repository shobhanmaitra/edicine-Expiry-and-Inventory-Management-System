const Medicine = require('../models/Medicine');
const Sale = require('../models/Sale');
const { allocate } = require('../utils/fefo');
const httpError = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');

exports.create = asyncHandler(async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw httpError(400, 'Add at least one medicine to the sale');

  // Validate and allocate every line first, so nothing is saved if one line fails.
  const plan = [];
  for (const line of items) {
    const qty = Number(line.quantity);
    if (!Number.isInteger(qty) || qty <= 0) throw httpError(400, 'Quantity must be a whole number above 0');
    const med = await Medicine.findOne({ _id: line.medicineId, owner: req.userId });
    if (!med) throw httpError(404, 'Medicine not found');
    const { allocations, shortfall } = allocate(med.batches, qty);
    if (shortfall > 0) throw httpError(400, `Not enough unexpired stock for ${med.name} (short by ${shortfall})`);
    plan.push({ med, qty, allocations });
  }

  const saleItems = [];
  let total = 0;
  for (const { med, qty, allocations } of plan) {
    allocations.forEach(({ batch, quantity }) => (batch.quantity -= quantity));
    await med.save();
    total += qty * med.price;
    saleItems.push({
      medicine: med._id, name: med.name, quantity: qty, price: med.price,
      batchesUsed: allocations.map(({ batch, quantity }) => ({ batchNo: batch.batchNo, quantity })),
    });
  }
  res.status(201).json(await Sale.create({ owner: req.userId, items: saleItems, total }));
});

exports.list = asyncHandler(async (req, res) => {
  res.json(await Sale.find({ owner: req.userId }).sort('-createdAt').limit(50));
});
