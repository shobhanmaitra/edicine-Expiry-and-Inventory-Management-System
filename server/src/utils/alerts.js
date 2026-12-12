const DAY = 24 * 60 * 60 * 1000;

function buildAlerts(medicines, now = new Date(), windowDays = 90) {
  const limit = new Date(now.getTime() + windowDays * DAY);
  const expired = [];
  const expiring = [];
  const lowStock = [];
  let stockValue = 0;

  for (const m of medicines) {
    let stock = 0;
    for (const b of m.batches) {
      if (b.quantity <= 0) continue;
      const expiry = new Date(b.expiryDate);
      const row = { medicineId: m._id, name: m.name, batchNo: b.batchNo, expiryDate: b.expiryDate, quantity: b.quantity, supplier: b.supplier };
      if (expiry < now) {
        expired.push(row);
      } else {
        stock += b.quantity;
        stockValue += b.quantity * (b.purchasePrice || 0);
        if (expiry <= limit) expiring.push({ ...row, daysLeft: Math.ceil((expiry - now) / DAY) });
      }
    }
    if (stock <= m.reorderLevel) lowStock.push({ medicineId: m._id, name: m.name, stock, reorderLevel: m.reorderLevel });
  }
  expiring.sort((a, b) => a.daysLeft - b.daysLeft);
  return { expired, expiring, lowStock, stockValue };
}

module.exports = { buildAlerts };
