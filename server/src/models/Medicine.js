const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema({
  batchNo: { type: String, required: [true, 'Batch number is required'], trim: true },
  expiryDate: { type: Date, required: [true, 'Expiry date is required'] },
  quantity: { type: Number, required: true, min: [0, 'Quantity cannot be negative'] },
  purchasePrice: { type: Number, default: 0, min: 0 },
  supplier: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['active', 'expired'], default: 'active' },
});

const medicineSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: [true, 'Medicine name is required'], trim: true },
    company: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: '' },
    price: { type: Number, required: [true, 'Selling price is required'], min: [0, 'Price cannot be negative'] },
    reorderLevel: { type: Number, default: 10, min: 0 },
    batches: [batchSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Medicine', medicineSchema);
