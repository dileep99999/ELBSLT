# Project Context

## Overview
The Employee Lunch & Breakfast Booking System is a web application designed to replace manual or unstructured meal booking processes in an organization. It digitizes the booking of breakfast and/or lunch for employees while enforcing strict deadlines and preventing errors or abuse.

The system consists of:
- A **public booking form** accessible to all employees (no login required).
- A **protected admin dashboard** (separate URL, login required) for viewing data and generating reports.

## Goals
- Ensure all bookings are made in advance (never same-day or past).
- Enforce a hard cutoff at 8:00 PM daily.
- Prevent double-bookings or fraudulent entries.
- Provide administrators with clear visibility into daily/weekly meal requirements for accurate catering planning.
- Store each day's booking as an independent record for easy querying and reporting.

## Key Stakeholders
- **Employees**: Submit or modify their own meal bookings.
- **Administrators**: View aggregated data, filter by date, and export PDF reports for kitchen/catering teams.
- **Catering Team**: Receive accurate headcounts via admin reports.

## Scope
- Bookings apply only to working days (weekend/holiday handling is out of scope for v1; assume standard Mon–Fri week).
- No payment integration.
- No employee directory sync (employees manually enter PS number and department).

## Technology Stack
- Frontend: React (with React Router, Axios, form/date libraries)
- Backend: Node.js + Express
- Database: MongoDB Atlas
- Authentication: JWT + bcrypt
- PDF Reports: pdfkit or similar