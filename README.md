# Nova Salon – Appointment Booking System

A beginner-friendly MERN project for a small salon.

## Features
- Customer signup and login
- Browse salon services
- Book an appointment
- View and cancel your own appointments
- Admin dashboard
- Admin can update appointment status and manage services
- MongoDB stores users, services, and appointments

## Deploying on Netlify

The site deploys to Netlify with no extra setup:

- `netlify.toml` builds the React app in `frontend/` and publishes `frontend/dist`.
- The API (`/api/*`) runs as a Netlify Server (`netlify/server/index.ts`).
- Data is stored in Netlify Database (managed Postgres). The schema lives in `db/schema.ts` and
  migrations in `netlify/database/migrations/` are applied automatically on deploy, including the
  four sample salon services.
- **The first account that signs up becomes the admin.** Every later signup is a customer.
- `JWT_SECRET` is optional. If you don't set it, a random secret is generated once and stored in the database.

To run everything locally with the Netlify CLI: `npm install`, then `netlify dev`.

The `backend/` folder below is the original Express + MongoDB version for running locally without Netlify.

## Requirements
- Node.js (LTS)
- MongoDB Atlas account
- VS Code

## 1. Configure the backend

Open a terminal:

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and add your own MongoDB connection string and a private JWT secret.

Example `.env`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/nova_salon
JWT_SECRET=change_this_to_a_long_random_secret
```

Do not share your `.env` file or upload it to GitHub.

Create the first admin account by signing up normally, then change that user's role to `admin` in MongoDB Atlas (`users` collection). This is a simple demo setup. Do not expose public admin signup in a real production application.

Add the sample salon services once:

```bash
npm run seed
```

Start the backend:

```bash
npm run dev
```

The API runs at `http://localhost:5000`.

## 2. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start React:

```bash
npm run dev
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

## Demo workflow
1. Create a customer account.
2. Log in and book a service.
3. Log out.
4. Log in as the admin account after changing its role in MongoDB.
5. Open Admin Dashboard to confirm and manage appointments.

## Project structure

```text
nova-salon/
  backend/
    models/
    routes/
    middleware/
    server.js
  frontend/
    src/
      components/
      pages/
      context/
      App.jsx
      main.jsx
      styles.css
```

## Notes
- Appointment time slots are checked on the server to avoid duplicate active bookings for the same date and time.
- This is a learning/demo project. Before real commercial use, add stronger validation, rate limiting, email verification, password reset, backups, and production security settings.
