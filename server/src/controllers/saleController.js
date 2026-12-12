const Medicine = require('../models/Medicine');
const Sale = require('../models/Sale');
const mongoose = require('mongoose');
const { allocateSequential } = require('../utils/fefo');
const httpError = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');

exports.create = asyncHandler(async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw httpError(400, 'Add at least one medicine to the sale');

  const groupedLines = new Map();
  for (const [index, line] of items.entries()) {
    if (!line || typeof line !== 'object' || Array.isArray(line)) {
      throw httpError(400, 'Each sale item must be an object');
    }
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw httpError(400, 'Quantity must be a whole number above 0');
    }
    if (typeof line.medicineId !== 'string' || !mongoose.isValidObjectId(line.medicineId)) {
      throw httpError(400, 'Each sale item must include a valid medicine ID');
    }

    const key = line.medicineId.toLowerCase();
    if (!groupedLines.has(key)) groupedLines.set(key, { medicineId: line.medicineId, lines: [] });
    groupedLines.get(key).lines.push({ index, quantity: line.quantity });
  }

  // Validate and allocate every line first, sharing remaining stock across duplicate lines.
  const plan = [];
  for (const { medicineId, lines } of groupedLines.values()) {
    const med = await Medicine.findOne({ _id: medicineId, owner: req.userId });
    if (!med) throw httpError(404, 'Medicine not found');
    const linePlans = allocateSequential(med.batches, lines.map(({ quantity }) => quantity));
    const shortfall = linePlans.reduce((total, linePlan) => total + linePlan.shortfall, 0);
    if (shortfall > 0) throw httpError(400, `Not enough unexpired stock for ${med.name} (short by ${shortfall})`);
    plan.push({ med, lines, linePlans });
  }

  const saleItems = new Array(items.length);
  let total = 0;
  for (const { med, lines, linePlans } of plan) {
    linePlans.forEach(({ allocations }, lineIndex) => {
      allocations.forEach(({ batch, quantity }) => (batch.quantity -= quantity));
      const line = lines[lineIndex];
      total += line.quantity * med.price;
      saleItems[line.index] = {
        medicine: med._id, name: med.name, quantity: line.quantity, price: med.price,
        batchesUsed: allocations.map(({ batch, quantity }) => ({ batchNo: batch.batchNo, quantity })),
      };
    });
    await med.save();
  }
  res.status(201).json(await Sale.create({ owner: req.userId, items: saleItems, total }));
});

exports.list = asyncHandler(async (req, res) => {
  res.json(await Sale.find({ owner: req.userId }).sort('-createdAt').limit(50));
});
