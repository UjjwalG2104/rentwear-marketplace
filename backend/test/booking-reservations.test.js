const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const Clothing = require('../models/Clothing');
const Rental = require('../models/Rental');
const { saveRentalStatus } = require('../utils/saveRentalStatus');

function rental(status = 'confirmed') {
  return { _id: 'rental', clothing: 'listing', status,
    startDate: new Date('2030-01-01'), endDate: new Date('2030-01-03'),
    save: mock.fn(async () => {}) };
}

test('confirmation reserves dates before persisting the rental', async () => {
  const item = rental();
  mock.method(Rental, 'checkAvailability', async () => true);
  mock.method(Clothing, 'updateOne', async (filter, update) => {
    assert.equal(item.save.mock.callCount(), 0);
    assert.equal(filter.isAvailable, true);
    assert.equal(filter.bookingReservations.$not.$elemMatch.startDate.$lte, item.endDate);
    assert.equal(update.$addToSet.bookingReservations.rental, item._id);
    return { matchedCount: 1 };
  });
  try { await saveRentalStatus(item); assert.equal(item.save.mock.callCount(), 1); }
  finally { mock.restoreAll(); }
});

test('an atomic reservation conflict prevents confirmation', async () => {
  const item = rental();
  mock.method(Rental, 'checkAvailability', async () => true);
  mock.method(Clothing, 'updateOne', async () => ({ matchedCount: 0 }));
  try {
    await assert.rejects(saveRentalStatus(item), { status: 409 });
    assert.equal(item.save.mock.callCount(), 0);
  } finally { mock.restoreAll(); }
});

test('cancellation persists before releasing its reservation', async () => {
  const item = rental('cancelled');
  mock.method(Clothing, 'updateOne', async (filter, update) => {
    assert.equal(item.save.mock.callCount(), 1);
    assert.deepEqual(update, { $pull: { bookingReservations: { rental: 'rental' } } });
  });
  try { await saveRentalStatus(item); }
  finally { mock.restoreAll(); }
});

test('failed saves never release a concurrent successful reservation', async () => {
  const item = rental();
  item.save = async () => { throw Object.assign(new Error('Stale write'), { name: 'VersionError' }); };
  mock.method(Rental, 'checkAvailability', async () => true);
  const writes = mock.method(Clothing, 'updateOne', async () => ({ matchedCount: 1 }));
  try {
    await assert.rejects(saveRentalStatus(item), { name: 'VersionError' });
    assert.equal(writes.mock.callCount(), 1);
    assert.ok(writes.mock.calls[0].arguments[1].$addToSet);
  } finally { mock.restoreAll(); }
});
