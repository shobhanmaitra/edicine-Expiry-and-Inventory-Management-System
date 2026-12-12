const fields = ['name', 'company', 'category', 'price', 'reorderLevel'];

const validateMedicineInput = (input, { partial = false } = {}) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'Medicine details are required';
  }

  const provided = fields.filter((field) => input[field] !== undefined);
  if (partial && provided.length === 0) {
    return 'Provide at least one medicine field to update';
  }

  if ((!partial || input.name !== undefined) &&
      (typeof input.name !== 'string' || input.name.trim() === '')) {
    return 'Medicine name is required';
  }
  for (const field of ['company', 'category']) {
    if (input[field] !== undefined && typeof input[field] !== 'string') {
      return `${field === 'company' ? 'Company' : 'Category'} must be text`;
    }
  }

  if ((!partial || input.price !== undefined) && !isNonNegativeNumber(input.price)) {
    return 'Selling price must be a non-negative number';
  }
  if (input.reorderLevel !== undefined &&
      (!isNonNegativeNumber(input.reorderLevel) || !Number.isInteger(Number(input.reorderLevel)))) {
    return 'Reorder level must be a non-negative whole number';
  }

  return null;
};

const isNonNegativeNumber = (value) => {
  if (typeof value !== 'number' && typeof value !== 'string') return false;
  if (typeof value === 'string' && value.trim() === '') return false;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0;
};

module.exports = validateMedicineInput;
