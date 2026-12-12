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

I used CodeZero during the development of PharmaStock to identify issues, plan improvements, implement changes, and verify the results. The following are three specific tasks where I used CodeZero:

1. Reliable FEFO Billing and Stock Allocation

Task: Improve the First Expiry First Out (FEFO) billing logic to handle duplicate medicine sale lines, shared stock allocation, malformed inputs, and expiry-date boundary conditions.

What it helped with: CodeZero helped update the FEFO utility and sale controller so duplicate medicine entries share the same available stock instead of allocating stock independently. It also added input validation and consistent UTC-based expiry-date handling.

What I verified independently: Ran npm --prefix server test and checked the test results. All 9 tests passed, covering FEFO ordering, expired batches, duplicate sale lines, stock shortfalls, invalid inputs, and expiry-date handling.

Outcome: Kept the changes after verification. The existing API response structure and unrelated billing behavior were preserved.

2. Broader Inventory Search

Task: Extend inventory search functionality to find medicines using their name, manufacturer/company, and category instead of searching by medicine name alone.

What it helped with: CodeZero updated the medicine controller to support escaped, case-insensitive partial matching across all three fields while retaining the existing owner filter. It also updated the inventory search placeholder to communicate the expanded search functionality.

What I verified independently: Ran npm --prefix server test and npm --prefix client run build to verify backend logic and frontend production compilation. Reviewed the modified controller, inventory page, and test cases.

Outcome: Kept the changes after verification. Search functionality was expanded without changing stock allocation or billing behavior.

3. Medicine Form Validation and Error Handling

Task: Improve medicine creation and update validation to reject incomplete or invalid medicine details and provide clearer feedback to users.

What it helped with: CodeZero introduced a reusable medicine validation utility, integrated it into the medicine controller for create and update operations, and improved frontend form feedback. Validation covers required medicine names, selling prices, optional company/category strings, and non-negative whole-number reorder levels.

What I verified independently: Ran npm --prefix server test and npm --prefix client run build. Reviewed the validation utility, controller integration, frontend changes, and focused test cases for invalid inputs and valid partial updates.

Outcome: Kept the changes after verification. Existing successful API response structures and partial-update behavior were preserved, without introducing a new update interface.

Overall Experience

CodeZero helped me understand existing code, plan targeted improvements, implement changes across the frontend and backend, and generate focused tests. I independently reviewed the modified files, executed the relevant test and build commands, and used Git to review, commit, and push the changes to GitHub.
