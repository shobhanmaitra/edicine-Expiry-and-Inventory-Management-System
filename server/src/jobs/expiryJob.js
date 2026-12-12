const cron = require('node-cron');
const Medicine = require('../models/Medicine');

async function markExpiredBatches() {
  const result = await Medicine.updateMany(
    { 'batches.expiryDate': { $lt: new Date() } },
    { $set: { 'batches.$[b].status': 'expired' } },
    { arrayFilters: [{ 'b.expiryDate': { $lt: new Date() }, 'b.status': { $ne: 'expired' } }] }
  );
  console.log(`[cron] expiry check done, medicines updated: ${result.modifiedCount}`);
}

module.exports = () => {
  markExpiredBatches().catch((e) => console.error('[cron] failed', e.message));
  cron.schedule('0 6 * * *', () => markExpiredBatches().catch((e) => console.error('[cron] failed', e.message)));
};
