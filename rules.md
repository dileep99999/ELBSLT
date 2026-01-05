# Business Rules

## 1. Booking Window & Cutoff
- Bookings can only be submitted or modified until **8:00 PM** of the current day (server time).
- After 8:00 PM, the system automatically closes booking for the next day; the window shifts forward.
- All bookings must apply to **future dates only** (earliest possible = next working day).

## 2. Booking Options
- Employees can book:
  - For the **next working day only** (single-day booking), or
  - For the **entire upcoming week** in one submission (weekly booking).
- Each day is treated independently: breakfast and/or lunch can be selected per day.
- Weekly booking covers the next Mon–Fri (or equivalent working days) starting from the next working day.

## 3. Duplicate Prevention
- An employee (identified by PS number) can have **only one booking record per date**.
- Attempts to book again for the same date result in error (or treat as modification if allowed before cutoff).

## 4. Data Entry Requirements
- Required fields: employee name, PS number, department code.
- Meal selection: at least one of breakfast or lunch must be chosen per day (optional enforcement).

## 5. Data Storage
- Each individual day’s selection is stored as a **separate document** in MongoDB.
- Compound unique index on `{ psNumber, date }` enforces no duplicates at database level.

## 6. Admin Access
- Admin interface is at a separate protected URL.
- Access requires login with pre-registered credentials (passwords hashed).
- Authentication via JWT; all admin endpoints protected.

## 7. Admin Capabilities
- View all bookings for a selected date or date range.
- See aggregated counts:
  - Total breakfast and lunch for the day/range.
  - Department-wise breakdown.
- Generate and download PDF reports for any single day or range (include tables and summaries).

## 7.1 Admin Analysis - Meal Counts
- For any selected date or date range, display:
  - **Breakfast Count**: Total employees who booked breakfast (includes only-breakfast + both-meals bookings).
  - **Lunch Count**: Total employees who booked lunch (includes only-lunch + both-meals bookings).
- If an employee books **both** breakfast and lunch, increment **both** counts separately.
- Example for a given date:
  - 10 booked only breakfast, 5 booked only lunch, 3 booked both
  - **Breakfast Count = 13** (10 + 3)
  - **Lunch Count = 8** (5 + 3)
- Counts update dynamically based on the selected date filter.

## 8. Validation & Error Handling
- Backend validates all rules before writing to database.
- Frontend shows clear error messages for invalid submissions (e.g., past cutoff, duplicate, invalid dates).