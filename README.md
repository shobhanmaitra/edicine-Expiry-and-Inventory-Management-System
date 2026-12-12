# PharmaStock: Medicine Expiry and Refill Manager for Pharmacies

A MERN app that helps small pharmacy owners track medicine stock **batch by batch**, so expired and out-of-stock medicines are caught before they cost money.

## Problem it solves

- Expired stock found too late, causing losses and legal risk
- Popular medicines running out unnoticed
- Paper registers and Excel sheets that are slow and error-prone
- Near-expiry stock not returned to suppliers in time

## Features

- Register / log in (JWT); each store sees only its own data
- Medicine catalog with search; multiple batches per medicine (batch no., expiry, quantity, cost, supplier)
- Dashboard: expired batches, expiring soon (30/60/90 days), low-stock reorder list, stock value
- Billing with **FEFO** (first-expiry-first-out): stock is taken from the earliest-expiring unexpired batch; expired stock is never sold
- Daily **node-cron** job (6 AM) marks expired batches
- Validation and consistent JSON error handling on every endpoint

## Tech stack

MongoDB (Mongoose), Express.js, React.js (Vite, React Router), Node.js, JWT, bcryptjs, node-cron

## Architecture

```
server/src
  models/       User, Medicine (embedded batches), Sale
  controllers/  auth, medicine, sale, dashboard
  routes/       single router, auth middleware on protected routes
  middleware/   auth (JWT), error (central handler)
  utils/        fefo.js, alerts.js (pure logic, unit tested)
  jobs/         expiryJob.js (node-cron)
client/src
  pages/        Login, Dashboard, Inventory, Sales
  api.js        fetch wrapper (token, errors)
```

Batches are embedded in the Medicine document, so a medicine and its stock are read and updated together.

## Setup

Requirements: Node 18+, a MongoDB instance (local or Atlas).

```bash
# Backend
cd server
cp .env.example .env        # set MONGO_URI and JWT_SECRET
npm install

# Frontend
cd ../client
npm install
```

## Run

```bash
# terminal 1
cd server && npm run dev     # http://localhost:5000

# terminal 2
cd client && npm run dev     # http://localhost:5173
```

Tests: `cd server && npm test` (FEFO allocation and alert logic).

## API summary

| Method     | Endpoint                            | Purpose                           |
| ---------- | ----------------------------------- | --------------------------------- |
| POST       | /api/auth/register, /api/auth/login | Auth                              |
| GET        | /api/dashboard?days=90              | Alerts and stock summary          |
| GET/POST   | /api/medicines                      | List (search with `?q=`) / create |
| PUT/DELETE | /api/medicines/:id                  | Update / delete                   |
| POST       | /api/medicines/:id/batches          | Add batch                         |
| DELETE     | /api/medicines/:id/batches/:batchId | Remove batch                      |
| GET/POST   | /api/sales                          | History / create sale (FEFO)      |

## Testing done

- Unit tests: FEFO order, expired batches skipped, shortfall reporting, alert classification
- Manual workflow checks: register, log in, add medicine, add batches, billing, dashboard alerts
- TODO: add your own manual test results and any bugs you fixed here

## Known limitations

- Sales update stock without a MongoDB transaction; two simultaneous sales of the same medicine could oversell
- Alerts are shown in the app only; no email or SMS yet
- No barcode scanning, returns, or multi-user roles per store

## AI development experience (Code0)

TODO: write this section yourself, honestly, after you use Code0. Suggested structure for each of 3-5 tasks:

- **Task:** what you asked Code0 to do
- **What it helped with:** the result
- **What I verified independently:** how you checked it (tests, manual run, reading the code)
- **Outcome:** what you kept, changed, or rejected
