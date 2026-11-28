module.exports = function validateIds(router) {
  for (const name of ['id', 'userId', 'clothingId', 'rentalId']) {
    router.param(name, (req, res, next, value) => {
      if (!/^[a-f\d]{24}$/i.test(value)) return res.status(400).json({ message: `Invalid ${name}` });
      next();
    });
  }
};
