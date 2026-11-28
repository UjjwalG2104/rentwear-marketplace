import { getRentalDays, calculatePrice } from './rental';

test('same-day and multi-day bookings count both endpoints', () => {
  expect(getRentalDays(new Date(2026, 10, 27), new Date(2026, 10, 27))).toBe(1);
  expect(getRentalDays(new Date(2026, 10, 27), new Date(2026, 10, 29))).toBe(3);
  expect(getRentalDays(null, null)).toBe(0);
});

test('weekly and monthly rates include remaining daily charges', () => {
  expect(calculatePrice({ days: 8, dailyPrice: 100, weeklyPrice: 500 })).toBe(600);
  expect(calculatePrice({ days: 31, dailyPrice: 100, monthlyPrice: 1500 })).toBe(1600);
});
