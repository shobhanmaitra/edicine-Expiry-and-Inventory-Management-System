function asValidDate(value, label) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new TypeError(`${label} must be a valid Date`);
  }
  return value;
}

function startOfUtcDay(date) {
  const validDate = asValidDate(date, 'date');
  return new Date(Date.UTC(validDate.getUTCFullYear(), validDate.getUTCMonth(), validDate.getUTCDate()));
}

function expiryDayEnd(expiryDate) {
  const validExpiryDate = expiryDate instanceof Date
    ? asValidDate(expiryDate, 'expiryDate')
    : typeof expiryDate === 'string' && expiryDate.trim()
      ? new Date(expiryDate)
      : null;
  if (!validExpiryDate || !Number.isFinite(validExpiryDate.getTime())) {
    throw new TypeError('expiryDate must be a valid Date');
  }
  return Date.UTC(
    validExpiryDate.getUTCFullYear(),
    validExpiryDate.getUTCMonth(),
    validExpiryDate.getUTCDate() + 1
  );
}

function isExpired(expiryDate, now = new Date()) {
  const validNow = asValidDate(now, 'now');
  return validNow.getTime() >= expiryDayEnd(expiryDate);
}

module.exports = { expiryDayEnd, isExpired, startOfUtcDay };
