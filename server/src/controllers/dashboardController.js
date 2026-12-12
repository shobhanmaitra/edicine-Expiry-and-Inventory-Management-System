const Medicine = require('../models/Medicine');
const { buildAlerts } = require('../utils/alerts');
const asyncHandler = require('../utils/asyncHandler');

exports.summary = asyncHandler(async (req, res) => {
  const medicines = await Medicine.find({ owner: req.userId });
  const days = Number(req.query.days) || 90;
  res.json({ totalMedicines: medicines.length, ...buildAlerts(medicines, new Date(), days) });
});
