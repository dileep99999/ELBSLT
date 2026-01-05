# 🥗 Employee Lunch & Breakfast Booking System (ELBSLT)

A web application to manage employee meal bookings with strict cutoff times and admin reporting.

![Status](https://img.shields.io/badge/Status-Development-yellow)
![Stack](https://img.shields.io/badge/Stack-MERN-blue)

## 🌟 Features
- **Public Booking Interface**: Simple form for employees to book meals.
- **Strict Cutoff**: Bookings automatically close at 8:00 PM (configurable).
- **Duplicate Prevention**: Prevents double-booking for the same date.
- **Admin Dashboard**:
  - Secure login
  - Meal counts analysis (Breakfast vs Lunch)
  - Department-wise breakdown
  - PDF Export for catering reports

## 📁 Project Structure
- **/frontend**: React + Vite application
- **/backend**: Node.js + Express API

## 🚀 Getting Started

### Prerequisites
- Node.js (v14+)
- MongoDB Atlas Connection String

### 1. Backend Setup
1. Navigate to backend: `cd backend`
2. Install dependencies: `npm install`
3. Create `.env` file: `cp .env.example .env`
4. **Update `.env` with your MongoDB URI**
5. Start server: `npm start` (Runs on port 5000)

### 2. Frontend Setup
1. Navigate to frontend: `cd frontend`
2. Install dependencies: `npm install`
3. Start dev server: `npm run dev` (Runs on port 5173)

## 🛡️ Admin Access
- **Register**: Use Postman/curl to POST to `/api/admin/register` (one-time setup)
- **Login**: Access `/admin/login` in the browser

## 🧪 Testing
- **API**: Import postman collection (if available) or check `src/routes`
- **Frontend**: Check `src/pages` for UI components

## 📝 License
ISC
