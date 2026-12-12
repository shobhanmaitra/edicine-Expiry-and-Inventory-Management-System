const jwt = require('jsonwebtoken');
const httpError = require('../utils/httpError');

module.exports = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(httpError(401, 'Please log in'));
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).id;
    next();
  } catch {
    next(httpError(401, 'Session expired, please log in again'));
  }
};
