// First-Expiry-First-Out: take stock from the batch that expires soonest, skipping expired batches.
const { expiryDayEnd, isExpired } = require('./expiryDate');

function validateBatch(batch, index) {
  if (!batch || typeof batch !== 'object' || Array.isArray(batch)) {
    throw new TypeError(`Batch at index ${index} must be an object`);
  }

  if (typeof batch.quantity !== 'number' || !Number.isFinite(batch.quantity) || batch.quantity < 0) {
    throw new TypeError(`Batch quantity at index ${index} must be a non-negative number`);
  }
  expiryDayEnd(batch.expiryDate);
}

function allocateSequential(batches, quantities, now = new Date()) {
  if (!Array.isArray(batches)) throw new TypeError('batches must be an array');
  if (!Array.isArray(quantities) || quantities.some((quantity) => !Number.isInteger(quantity) || quantity <= 0)) {
    throw new TypeError('quantities must contain positive integers');
  }

  batches.forEach(validateBatch);
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new TypeError('now must be a valid Date');
  }

  const remaining = batches
    .map((batch) => ({ batch, quantity: batch.quantity }))
    .filter(({ batch, quantity }) => quantity > 0 && !isExpired(batch.expiryDate, now))
    .sort((a, b) => expiryDayEnd(a.batch.expiryDate) - expiryDayEnd(b.batch.expiryDate));

  return quantities.map((quantity) => {
    let needed = quantity;
    const allocations = [];
    for (const available of remaining) {
      if (needed <= 0) break;
      const take = Math.min(available.quantity, needed);
      if (take > 0) {
        allocations.push({ batch: available.batch, quantity: take });
        available.quantity -= take;
        needed -= take;
      }
    }
    return { allocations, shortfall: needed };
  });
}

function allocate(batches, quantity, now = new Date()) {
  return allocateSequential(batches, [quantity], now)[0];
}

module.exports = { allocate, allocateSequential };
