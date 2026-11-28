import { differenceInCalendarDays } from 'date-fns';

/**
 * Inclusive day count: both start and end dates count.
 * Mar 10 → Mar 12 = 3 days.
 * Uses date-fns differenceInCalendarDays which works on local dates (IST)
 * and avoids timezone/DST drift.
 */
export const getRentalDays = (start, end) => {
  if (!start || !end) return 0;
  return differenceInCalendarDays(end, start) + 1;
};

/**
 * Calculate rental price using weekly/monthly tier discounts.
 * Mirrors backend Rental.calculateTotalPrice exactly.
 */
export const calculatePrice = ({ days, dailyPrice, weeklyPrice, monthlyPrice }) => {
  if (!days || days < 1) return 0;
  let price = 0;

  if (days >= 30 && monthlyPrice) {
    const months = Math.floor(days / 30);
    const remainingDays = days % 30;
    price = (months * monthlyPrice) + (remainingDays * dailyPrice);
  } else if (days >= 7 && weeklyPrice) {
    const weeks = Math.floor(days / 7);
    const remainingDays = days % 7;
    price = (weeks * weeklyPrice) + (remainingDays * dailyPrice);
  } else {
    price = days * dailyPrice;
  }

  return price;
};

