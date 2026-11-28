// Reject query operators and invalid pagination before they reach MongoDB.
module.exports = function validateQuery(req, res, next) {
  for (const value of Object.values(req.query)) {
    if (typeof value !== 'string') return res.status(400).json({ message: 'Query parameters must be strings' });
  }
  for (const key of ['page', 'limit']) {
    if (req.query[key] !== undefined && (!/^\d+$/.test(req.query[key]) || !Number.isSafeInteger(Number(req.query[key])) || Number(req.query[key]) < 1 || (key === 'limit' && Number(req.query[key]) > 1000))) {
      return res.status(400).json({ message: `Invalid ${key}` });
    }
  }
  next();
};
