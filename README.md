# Full Stack Data Cleaning Web Application

A complete, production-ready MERN stack application designed to securely upload, analyze, and smartly clean CSV datasets without relying on Python microservices. Everything is built purely in Node.js and React.

## Key Features

- **Authentication System:** JWT-based login/registration with Mongoose & bcrypt.
- **Intelligent Data Engine:** Automatically parses CSVs, detects nulls, duplicates, and column types.
- **Customizable Cleaning:** Optional toggles to handle missing data (mean/median/drop/default), standardize text & dates, and remove duplicates.
- **Sleek UI:** Modern glassmorphism UI built entirely with Vanilla CSS (no Tailwind).

---

## File Structure
- `/backend`: Node.js Express server with Mongoose schemas, Auth middleware, and Custom `DataCleaningService`.
- `/frontend`: React + Vite application with fully responsive Vanilla CSS styling.

## Local Setup Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB (Running locally on `mongodb://localhost:27017` or use Atlas URI)

### 1. Setup Backend
```bash
cd backend
npm install
npm start
# Creates the DB connection and listens on port 5000
```
> Note: Ensure `.env` is setup. A `.env.example` is provided inside `/backend`.

### 2. Setup Frontend
```bash
cd frontend
npm install
npm run dev
# Starts Vite local server on port 3000
```

### 3. Usage
- Navigate to `http://localhost:3000`
- Register an account.
- Upload a `.csv` file.
- View the intelligent analysis and select data handling checkboxes.
- Clean and download the resultant file.
