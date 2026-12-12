const Medicine = require('../models/Medicine');
const httpError = require('../utils/httpError');
const asyncHandler = require('../utils/asyncHandler');
const validateMedicineInput = require('../utils/medicineValidation');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const findOwned = async (req) => {
  const med = await Medicine.findOne({ _id: req.params.id, owner: req.userId });
  if (!med) throw httpError(404, 'Medicine not found');
  return med;
};

exports.list = asyncHandler(async (req, res) => {
  const filter = { owner: req.userId };
  if (req.query.q) filter.name = new RegExp(escapeRegex(String(req.query.q)), 'i');
  res.json(await Medicine.find(filter).sort('name'));
});

exports.create = asyncHandler(async (req, res) => {
  const validationError = validateMedicineInput(req.body);
  if (validationError) throw httpError(400, validationError);
  const { name, company, category, price, reorderLevel } = req.body;
  res.status(201).json(await Medicine.create({ owner: req.userId, name, company, category, price, reorderLevel }));
});

exports.update = asyncHandler(async (req, res) => {
  const validationError = validateMedicineInput(req.body, { partial: true });
  if (validationError) throw httpError(400, validationError);
  const med = await findOwned(req);
  ['name', 'company', 'category', 'price', 'reorderLevel'].forEach((k) => req.body[k] !== undefined && (med[k] = req.body[k]));
  res.json(await med.save());
});

exports.remove = asyncHandler(async (req, res) => {
  await (await findOwned(req)).deleteOne();
  res.json({ message: 'Medicine deleted' });
});

exports.addBatch = asyncHandler(async (req, res) => {
  const med = await findOwned(req);
  const { batchNo, expiryDate, quantity, purchasePrice, supplier } = req.body;
  const expiry = new Date(expiryDate);
  if (!expiryDate || isNaN(expiry)) throw httpError(400, 'Enter a valid expiry date');
  if (expiry < new Date()) throw httpError(400, 'Expiry date must be in the future');
  if (!Number.isInteger(Number(quantity)) || Number(quantity) <= 0) throw httpError(400, 'Quantity must be a whole number above 0');
  if (med.batches.some((b) => b.batchNo === batchNo)) throw httpError(409, 'This batch number already exists for the medicine');
  med.batches.push({ batchNo, expiryDate: expiry, quantity: Number(quantity), purchasePrice, supplier });
  res.status(201).json(await med.save());
});

exports.removeBatch = asyncHandler(async (req, res) => {
  const med = await findOwned(req);
  const batch = med.batches.id(req.params.batchId);
  if (!batch) throw httpError(404, 'Batch not found');
  batch.deleteOne();
  res.json(await med.save());
});
