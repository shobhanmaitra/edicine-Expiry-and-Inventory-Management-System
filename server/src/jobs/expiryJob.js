const cron = require('node-cron');
const Medicine = require('../models/Medicine');
const { startOfUtcDay } = require('../utils/expiryDate');

async function markExpiredBatches() {
  const expiredBefore = startOfUtcDay(new Date());
  const result = await Medicine.updateMany(
    { 'batches.expiryDate': { $lt: expiredBefore } },
    { $set: { 'batches.$[b].status': 'expired' } },
    { arrayFilters: [{ 'b.expiryDate': { $lt: expiredBefore }, 'b.status': { $ne: 'expired' } }] }
  );
  console.log(`[cron] expiry check done, medicines updated: ${result.modifiedCount}`);
}

module.exports = () => {
  markExpiredBatches().catch((e) => console.error('[cron] failed', e.message));
  cron.schedule('0 6 * * *', () => markExpiredBatches().catch((e) => console.error('[cron] failed', e.message)));
};
