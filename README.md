# Smart Care - Smart Healthcare Appointment & Follow-up Platform

Smart Care is a modern SaaS platform designed to optimize doctor-patient scheduling, pre-visit symptom evaluation, and post-visit recovery. By combining Google Gemini AI assisted symptom analysis with automatic Google Calendar scheduling and Node-Cron medication alerts, the platform delivers a premium, production-ready solution for digital clinics.

---
![Vercel](https://img.shields.io/badge/Frontend-Vercel-black?logo=vercel)
![Render](https://img.shields.io/badge/Backend-Render-46E3B7?logo=render)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248?logo=mongodb)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)

## ✨ Key Features

- 🤖 Google Gemini AI powered pre-visit symptom analysis
- 📅 Automatic Google Calendar appointment synchronization
- 📧 Email confirmations using Nodemailer SMTP
- ⏰ Automated medication reminders with Node-Cron
- 🔐 JWT Authentication with Role-Based Access Control (Patient, Doctor, Admin)
- 👨‍⚕️ Doctor availability and appointment scheduling
- 📊 Interactive dashboards for Patients, Doctors, and Administrators
- 📈 Admin analytics with appointment and registration insights
- ☁️ Production deployment using Vercel + Render + MongoDB Atlas

---

## 🛠 Tech Stack

| Category | Technologies |
|----------|--------------|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Authentication | JWT |
| AI | Google Gemini API |
| Calendar | Google Calendar API |
| Email | Nodemailer SMTP |
| Scheduling | Node-Cron |
| Deployment | Vercel, Render |

## Folder Structure

```
SmartCare/
├── .env.example
├── README.md
├── SYSTEM_DESIGN.md
├── backend/
│   ├── src/
│   │   ├── config/          # Configurations
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Protected paths, JWT, and Role guards
│   │   ├── models/          # Mongoose models
│   │   ├── routes/          # API route definitions
│   │   ├── services/        # Nodemailer, Gemini, Calendar Sync services
│   │   └── app.js           # Server index
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/      # Common UI elements
    │   ├── context/         # AuthSession & Toast global contexts
    │   ├── pages/           # Pages (Admin, Doctor, Patient portals)
    │   ├── services/        # Axios API instances
    │   ├── App.jsx          # Route layout
    │   └── index.css        # Tailwind styles & glassmorphic classes
    ├── tailwind.config.js
    └── package.json
```

---

## 🔑 Demo Credentials

### Patient
Email: patient@smartcare.com
Password: SmartCare123

### Doctor
Email: doctor@smartcare.com
Password: SmartCare123

### Admin
Email: admin@smartcare.com
Password: SmartCare123

## Setup & Installations

### Prerequisites
* Node.js (v18+)
* MongoDB Atlas cluster (or local MongoDB database instance)
* Google Cloud Console Developer account (for Calendar OAuth Client)
* Gemini API Key (obtain from Google AI Studio)

### Backend Configuration
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create your `.env` configuration file from the template:
   ```bash
   cp ../.env.example .env
   ```
3. Populate the variables in `.env` (refer to the Environment Variables section below).
4. Start the development server:
   ```bash
   npm run dev
   ```

### Frontend Configuration
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Build or start the development client:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Environment Variables

Your `.env` file should contain the following credentials:

```ini
PORT=5000
MONGODB_URI=your-mongodb-atlas-connection-string
JWT_SECRET=your-secure-jwt-signing-secret

# Google Gemini API
GEMINI_API_KEY=your-gemini-studio-api-key

# Nodemailer SMTP Configuration
EMAIL_USER=your-clinic-gmail@gmail.com
EMAIL_PASS=your-gmail-app-password

# Google Calendar API Client
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
GOOGLE_REDIRECT_URI=your-backend-url/api/calendar/oauth2callback

Example (Local):http://localhost:5000/api/calendar/oauth2callback
Example (Production):https://your-backend.onrender.com/api/calendar/oauth2callback
```

---

## Google Calendar API Integration Walkthrough

To enable calendar syncing:
1. Go to the [Google Cloud Developer Console](https://console.cloud.google.com/).
2. Create a new Project and enable the **Google Calendar API**.
3. Set up the **OAuth Consent Screen** (specify User Type: External, and add scope `.../auth/calendar`).
4. Navigate to **Credentials** -> **Create Credentials** -> **OAuth Client ID**.
5. Select Application Type: **Web Application**.
6. Under **Authorized redirect URIs**, add `http://localhost:5000/api/calendar/oauth2callback`.
7. Retrieve your Client ID and Client Secret, and save them in the backend `.env` file.
8. Log in as an Administrator and visit `/api/calendar/auth-url` to complete clinic calendar authorization.

---


## 🏗 System Architecture

```text
Patient
   │
   ▼
React Frontend (Vercel)
   │
   ▼
REST API
   │
   ▼
Express.js Backend (Render)
   │
   ├── MongoDB Atlas
   ├── Google Gemini API
   ├── Google Calendar API
   ├── Nodemailer SMTP
   └── Node-Cron Scheduler
```

---

## 📚 API Documentation

### Auth Module (`/api/auth`)
* `POST /register` – Registers a patient profile.
* `POST /login` – Log in (supports role selection).
* `GET /me` – Verifies user session.

### Appointments Module (`/api/appointments`)
* `GET /slots` – Lists available slots categorized by time of day.
* `POST /book` – Books a slot, triggers Gemini pre-visit screening, and syncs to Google Calendar.
* `POST /reschedule/:id` – Reschedules an appointment.
* `POST /cancel/:id` – Cancels an appointment.

### Patients Module (`/api/patients`)
* `GET /dashboard` – Fetches upcoming appointments and reminders.
* `GET /doctors` – Searches and filters doctors.
* `GET /reminders` – Lists medication reminders.
* `PATCH /reminders/:id/toggle` – Toggles reminder status.
* `PUT /profile` – Updates patient profile.

### Doctors Module (`/api/doctors`)
* `GET /dashboard` – Fetches consultation queue and statistics.
* `PUT /appointments/:id/consultation` – Saves diagnosis, prescription, and consultation notes.
* `PUT /profile` – Updates doctor availability.

### Admin Module (`/api/admin`)
* `GET /stats` – Retrieves dashboard statistics.
* `POST /doctors` – Creates a doctor account.
* `PUT /doctors/:id` – Updates doctor details.
* `PATCH /doctors/:id/toggle` – Enables or disables a doctor.
* `DELETE /doctors/:id` – Deletes a doctor profile.
* `GET /appointments` – Lists all appointments.

---

## 🚀 Deployment Guide

### Database (MongoDB Atlas)
1. Set up a free-tier MongoDB Atlas cluster.
2. Allow `0.0.0.0/0` under Network Access.
3. Add the connection string to your backend environment variables.

### Backend (Render)
1. Connect the repository.
2. Create a **Node Web Service**.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add all environment variables.

### Frontend (Vercel)
1. Import the repository.
2. Framework: **Vite**
3. Root Directory: `frontend`
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Set `VITE_API_URL` to your Render backend URL.