const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const Rental = require('../models/Rental');
const Clothing = require('../models/Clothing');
const { parseRentalDate } = require('../utils/dates');
const escapeSearch = require('../utils/search');
const validateQuery = require('../middleware/validateQuery');
const rentalRouter = require('../routes/rentals');
const clothingRouter = require('../routes/clothing');

function response() {
  return { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
}
function route(router, path, method) {
  return router.stack.find(layer => layer.route?.path === path && layer.route.methods[method]).route.stack;
}
async function run(router, path, method, req) {
  const stack = route(router, path, method);
  const res = response();
  // Authentication is replaced by the supplied identity; validation and handler are real.
  for (const layer of stack.slice(1)) {
    if (layer.handle.run) await layer.handle.run(req);
    else await layer.handle(req, res);
  }
  return res;
}

test('calendar dates reject impossible dates and preserve inclusive duration', () => {
  assert.equal(parseRentalDate('2026-02-30'), null);
  assert.equal(parseRentalDate('invalid'), null);
  assert.equal(parseRentalDate('2026-11-27').toISOString(), '2026-11-27T00:00:00.000Z');
  assert.equal(Rental.getInclusiveDays('2026-11-27', '2026-11-29T23:59:59Z'), 3);
  assert.equal(Rental.getInclusiveDays('2026-11-27', '2026-11-27'), 1);
});

test('search treats regex metacharacters as literal text', () => {
  const search = '(silk)+[dress].*';
  assert.ok(new RegExp(escapeSearch(search)).test(search));
  assert.equal(new RegExp(escapeSearch(search)).test('silksilkdress'), false);
});

test('pagination rejects zero, fractions, and Mongo query operators', () => {
  for (const query of [{ page: '0' }, { limit: '-1' }, { page: '1.2' }, { status: { $ne: 'cancelled' } }]) {
    const res = response();
    validateQuery({ query }, res, () => assert.fail('Invalid query accepted'));
    assert.equal(res.statusCode, 400);
  }
  let passed = false;
  validateQuery({ query: { page: '2', limit: '12' } }, response(), () => { passed = true; });
  assert.ok(passed);
});

test('unrelated users cannot dispute rentals', async () => {
  mock.method(Rental, 'findById', async () => ({ owner: 'owner', renter: 'renter', status: 'active' }));
  try {
    const res = await run(rentalRouter, '/:id/status', 'put', { userId: 'stranger', params: { id: 'rental' }, body: { status: 'disputed' } });
    assert.equal(res.statusCode, 403);
  } finally { mock.restoreAll(); }
});

test('completed rentals cannot be reopened and renters cannot release deposits', async () => {
  for (const [existing, requested, user, expected] of [['completed', 'confirmed', 'owner', 400], ['returned', 'completed', 'renter', 403]]) {
    mock.method(Rental, 'findById', async () => ({ owner: 'owner', renter: 'renter', status: existing }));
    try {
      const res = await run(rentalRouter, '/:id/status', 'put', { userId: user, params: { id: 'rental' }, body: { status: requested } });
      assert.equal(res.statusCode, expected);
    } finally { mock.restoreAll(); }
  }
});

test('confirming a request rechecks overlapping bookings', async () => {
  mock.method(Rental, 'findById', async () => ({ owner: 'owner', renter: 'renter', status: 'pending' }));
  mock.method(Rental, 'checkAvailability', async () => false);
  try {
    const res = await run(rentalRouter, '/:id/status', 'put', { userId: 'owner', params: { id: 'rental' }, body: { status: 'confirmed' } });
    assert.equal(res.statusCode, 409);
  } finally { mock.restoreAll(); }
});

test('online payment claims are rejected before booking creation', async () => {
  const res = await run(rentalRouter, '/', 'post', { body: { clothing: '507f1f77bcf86cd799439011', startDate: '2030-01-01', endDate: '2030-01-02', deliveryMethod: 'pickup', paymentMethod: 'card' } });
  assert.equal(res.statusCode, 400);
  assert.ok(res.body.errors.some(error => error.path === 'paymentMethod'));
});

test('listing updates cannot change ownership or rating counters', async () => {
  mock.method(Clothing, 'findById', async () => ({ owner: 'owner', rentalPeriod: { minDays: 1, maxDays: 30 } }));
  let written;
  mock.method(Clothing, 'findByIdAndUpdate', (id, update) => {
    written = update;
    return { populate: async () => update };
  });
  try {
    const res = await run(clothingRouter, '/:id', 'put', { userId: 'owner', params: { id: 'listing' }, body: { title: 'Updated outfit', owner: 'stranger', averageRating: 5, $set: { owner: 'stranger' } } });
    assert.equal(res.statusCode, 200);
    assert.equal(written.title, 'Updated outfit');
    assert.equal(written.owner, undefined);
    assert.equal(written.averageRating, undefined);
    assert.equal(written.$set, undefined);
  } finally { mock.restoreAll(); }
});
