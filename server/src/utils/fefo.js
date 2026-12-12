// First-Expiry-First-Out: take stock from the batch that expires soonest, skipping expired batches.
function allocate(batches, quantity, now = new Date()) {
  const usable = batches
    .filter((b) => b.quantity > 0 && new Date(b.expiryDate) >= now)
    .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));

  let needed = quantity;
  const allocations = [];
  for (const batch of usable) {
    if (needed <= 0) break;
    const take = Math.min(batch.quantity, needed);
    allocations.push({ batch, quantity: take });
    needed -= take;
  }
  return { allocations, shortfall: needed };
}

module.exports = { allocate };
