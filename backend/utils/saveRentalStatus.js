const Clothing = require('../models/Clothing');
const Rental = require('../models/Rental');

const transitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['active', 'cancelled'],
  active: ['returned', 'disputed'],
  returned: ['completed', 'disputed'],
  disputed: [], completed: [], cancelled: []
};

function conflict(message) {
  return Object.assign(new Error(message), { status: 409 });
}

async function saveRentalStatus(rental) {
  if (['confirmed', 'active'].includes(rental.status)) {
    // Covers existing bookings created before atomic reservations were introduced.
    if (!await Rental.checkAvailability(rental.clothing, rental.startDate, rental.endDate, rental._id)) {
      throw conflict('These dates have already been booked');
    }
    // One atomic write on the listing serializes overlapping confirmations,
    // including requests handled by different server processes.
    const reserved = await Clothing.updateOne({
      _id: rental.clothing,
      isAvailable: true,
      bookingReservations: { $not: { $elemMatch: {
        rental: { $ne: rental._id },
        startDate: { $lte: rental.endDate },
        endDate: { $gte: rental.startDate }
      } } }
    }, { $addToSet: { bookingReservations: {
      rental: rental._id, startDate: rental.startDate, endDate: rental.endDate
    } } });
    if (!reserved.matchedCount) throw conflict('The item is unavailable or these dates are already reserved');
  }

  // Do not release a reservation on failed saves: a concurrent request for the
  // same rental may have succeeded. Retrying is safe, or cancelling releases it.
  await rental.save();
  if (['cancelled', 'returned', 'completed'].includes(rental.status)) {
    await Clothing.updateOne({ _id: rental.clothing }, {
      $pull: { bookingReservations: { rental: rental._id } }
    });
  }
}

module.exports = { saveRentalStatus, transitions };
