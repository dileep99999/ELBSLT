/**
 * Date utility functions for booking system
 */

/**
 * Get current time in configured timezone
 */
const getCurrentTime = () => {
    const timezone = process.env.TIMEZONE || 'Asia/Kolkata';
    return new Date().toLocaleString('en-US', { timeZone: timezone });
};

/**
 * Check if booking for a specific date is allowed based on cutoff time
 */
const checkCutoff = (bookingDate) => {
    const timezone = process.env.TIMEZONE || 'Asia/Kolkata';
    const cutoffHour = parseInt(process.env.CUTOFF_HOUR) || 20;
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: timezone }));

    // Normalize booking date
    const targetDate = new Date(bookingDate);
    targetDate.setHours(0, 0, 0, 0);

    // Get next working day from NOW
    const nextWorkingDay = getNextWorkingDay(now);
    nextWorkingDay.setHours(0, 0, 0, 0);

    // If target date is BEFORE next working day (e.g. today or past), validBookingDate handles it, 
    // but strict cutoff would say "too late".

    // logic: 
    // 1. If date > nextWorkingDay -> ALLOWED (future planning)
    // 2. If date == nextWorkingDay -> Check HOUR.

    if (targetDate.getTime() > nextWorkingDay.getTime()) {
        return { allowed: true };
    }

    if (targetDate.getTime() === nextWorkingDay.getTime()) {
        if (now.getHours() >= cutoffHour) {
            return {
                allowed: false,
                message: `Booking for next working day (${targetDate.toLocaleDateString()}) closed at ${cutoffHour}:00 PM.`
            };
        }
    }

    return { allowed: true };
};

/**
 * Get the next working day (skips weekends)
 */
const getNextWorkingDay = (fromDate = new Date()) => {
    const date = new Date(fromDate);
    date.setDate(date.getDate() + 1);

    // Skip Saturday (6) and Sunday (0)
    while (date.getDay() === 0 || date.getDay() === 6) {
        date.setDate(date.getDate() + 1);
    }

    return date;
};

/**
 * Get upcoming week's working days (Mon-Fri)
 */
const getUpcomingWeekDays = () => {
    const days = [];
    let currentDate = getNextWorkingDay();

    while (days.length < 5) {
        if (currentDate.getDay() !== 0 && currentDate.getDay() !== 6) {
            days.push(new Date(currentDate));
        }
        currentDate.setDate(currentDate.getDate() + 1);
    }

    return days;
};

/**
 * Check if a date is a valid future working day
 */
const isValidBookingDate = (date) => {
    const bookingDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    bookingDate.setHours(0, 0, 0, 0);

    // Must be future date
    if (bookingDate <= today) return false;

    // Must be a working day (Mon-Fri)
    const day = bookingDate.getDay();
    if (day === 0 || day === 6) return false;

    return true;
};

/**
 * Normalize date to start of day (midnight)
 */
const normalizeDate = (date) => {
    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
};

module.exports = {
    getCurrentTime,
    checkCutoff,
    getNextWorkingDay,
    getUpcomingWeekDays,
    isValidBookingDate,
    normalizeDate
};
