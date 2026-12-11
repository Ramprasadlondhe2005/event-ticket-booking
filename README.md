# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **TypeScript, Express, MongoDB (Mongoose), React, and Tailwind CSS**, following a disciplined **Test-Driven Development (Red → Green → Refactor)** workflow.

## Live Deployment

- **Frontend (Vercel):** https://event-ticket-booking-lyart.vercel.app
- **Backend API (Render):** https://event-ticket-booking-1-cxnd.onrender.com *(Health check: [`/api/health`](https://event-ticket-booking-1-cxnd.onrender.com/api/health))*

> *(Note: The Render free-tier backend spins down after inactivity; the initial request may take ~30–50 seconds to wake up.)*

---

## Core Features

### Backend REST API (`/api`)
- **JWT Authentication & Role-Based Access Control:** User registration, login, bcrypt password hashing, privilege-escalation protection on signup, and `user` / `admin` role guards.
- **Event Management (Protected):**
  - `POST /api/events` *(Admin)* — Create events with case-insensitive unique `eventCode`.
  - `GET /api/events` — List upcoming events sorted chronologically (`?includePast=true` for Admins).
  - `GET /api/events/search` — Filter upcoming events by keyword (`q`), `name`, `venue`, `category`, date range (`startDate`/`endDate`), and price range (`minPrice`/`maxPrice`).
  - `PUT /api/events/:id` & `DELETE /api/events/:id` *(Admin)* — Update or remove events while protecting `eventCode` uniqueness.
- **Bookings & Seat Inventory (Protected):**
  - `POST /api/events/:id/book` — Validates whole-number tickets (`>= 1`), blocks past events, snapshots `totalPrice` at booking time, and decrements `seatsAvailable` atomically using conditional MongoDB `findOneAndUpdate` to prevent concurrent overbooking.
  - `POST /api/events/:id/add-seats` *(Admin)* — Add whole-number seat batches to an event.
  - `GET /api/bookings/me` — View personal booking history with event metadata.
  - `POST /api/bookings/:id/cancel` — Owner-only cancellation before event start time with atomic `confirmed → cancelled` transition to prevent double-restoration of seats.

### Frontend SPA (React + TypeScript + Tailwind CSS)
- **Splash Intro, Welcome Landing & Auth Flow:** Refresh-aware animated `SplashScreen` intro leading into a dark editorial `LandingPage` welcome experience at `/` (for unauthenticated visitors) and tabbed Sign In & Registration views requiring explicit Sign In after account creation.
- **Events Dashboard:** Upcoming events grid with keyword, category, venue, price range, and date range filters, one-click category filter pills, client-side sorting (`Soonest`, `Price`, `Most Seats`), and disabled `"Sold Out"` / `"Event Started"` states.
- **Booking Modal:** Whole-number ticket selector with real-time total price preview.
- **My Bookings:** Pass wallet showing status (`confirmed` / `cancelled`), locked-in total price, a printable **E-Ticket Pass Modal** (`PASS-...` reference), and `"Cancel Booking"` actions restricted to cancellable upcoming bookings.
- **Admin Studio:** Role-gated management dashboard with live inventory summary metrics (`Total Events`, `Upcoming`, `Sold Out`, `Total Available Seats`), create/edit forms, delete confirmation dialog, and seat top-ups.

---

## Architecture & Engineering Choices

```text
event-ticket-booking/
├── .github/workflows/ci.yml   # GitHub Actions CI (MongoDB 7 + backend + frontend)
├── backend/
│   ├── src/
│   │   ├── config/            # Environment & isolated test/dev MongoDB connection
│   │   ├── errors/            # Operational AppError hierarchy (400/401/403/404/409)
│   │   ├── middleware/        # JWT authenticate, requireRole, validateObjectId, errorHandler
│   │   ├── modules/
│   │   │   ├── auth/          # User model, Zod validators, auth service/controller/routes
│   │   │   ├── events/        # Event model, regex-safe search, CRUD routes
│   │   │   └── bookings/      # Booking model, atomic reservation & cancellation
│   │   └── scripts/seed.ts    # Idempotent demo seeder
│   └── tests/                 # Supertest integration suites against real MongoDB
├── frontend/
│   └── src/
│       ├── api/               # Typed fetch client
│       ├── components/        # Navbar, SplashScreen, EventCard, BookingModal, BookingPassModal, EventFormModal
│       ├── context/           # AuthProvider
│       ├── pages/             # LandingPage, AuthPage, EventsDashboard, MyBookingsPage, AdminPanel
│       └── tests/             # React Testing Library component & page tests
├── docs/screenshots/          # Application screenshots
├── prompts/                   # Unedited AI pairing session logs
└── TEST_REPORT.md             # Test execution & v8 coverage report
```

### Key Design Decisions
1. **MongoDB + Atomic Conditional Updates:** Uses Mongoose models with normalized `eventCodeNormalized` unique indexing and atomic `findOneAndUpdate` filters (`seatsAvailable >= tickets`, `dateTime > now`) so concurrent booking requests cannot oversell seats, plus compensation rollback if booking persistence fails.
2. **Price Snapshotting:** `Booking.totalPrice` stores `event.ticketPrice * tickets` at booking time so later price edits by an organizer never alter historical receipts.
3. **SOLID Modular Separation:** Controllers strictly validate payloads with Zod and delegate business rules to focused domain services (`auth.service.ts`, `event.service.ts`, `booking.service.ts`).

---

## Local Setup & Running

### Prerequisites
- **Node.js** `20+` (verified on `v22.17.1`) and **npm**
- **MongoDB** (MongoDB Atlas URI, local MongoDB, or `docker compose up -d` using the included `docker-compose.yml`)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Update MONGO_URI and JWT_SECRET inside backend/.env

# Optional: Seed demo admin, demo user, and 5 sample events
npm run seed

# Start API server (http://localhost:5000)
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env

# Start Vite SPA (http://localhost:5173)
npm run dev
```

### 3. Running Tests
```bash
# Backend integration tests + v8 coverage (uses isolated MONGO_TEST_DB_NAME)
cd backend
npm run typecheck
npm run test:coverage

# Frontend component tests + production build
cd ../frontend
npm run typecheck
npm test
npm run build
```

See [TEST_REPORT.md](./TEST_REPORT.md) for full test results and coverage metrics.

### Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **User** | `user@stagepass.dev` | `User@1234` |
| **Admin** | `admin@stagepass.dev` | `Admin@1234` |

---

## Screenshots

### Sign In & Registration
![Auth Page](./docs/screenshots/01-auth.png)

### Upcoming Events Dashboard & Multi-Filter Search
![Events Dashboard](./docs/screenshots/02-events-dashboard.png)

### Ticket Booking Modal (Dynamic Price & Whole-Number Validation)
![Booking Modal](./docs/screenshots/03-booking-modal.png)

### My Bookings & Owner-Only Cancellation
![My Bookings](./docs/screenshots/04-my-bookings.png)

### Admin Studio (Event CRUD & Seat Management)
![Admin Studio](./docs/screenshots/05-admin-studio.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used interactively as a pair-programming partner throughout backend TDD, React SPA implementation, CI pipeline setup, and documentation.

### How AI Assisted My Workflow
1. **Architecture & Edge-Case Brainstorming:** Discussed stack trade-offs (TypeScript + Express + Mongoose vs. SQL options) and identified subtle domain edge cases upfront — including atomic seat reservation to prevent race-condition overbooking, snapshotting `totalPrice` at booking time, case-insensitive `eventCode` uniqueness, and Express `/search` vs `/:id` route ordering.
2. **Test-Driven Development (Red → Green → Refactor):**
   - Wrote failing Supertest integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) and React Testing Library tests (`AppComponents.test.tsx`) first and committed each RED phase before implementing code.
   - Iteratively built minimal modular services, controllers, and React components to turn suites GREEN, followed by extracting shared middleware (`validateObjectId.ts`) during Refactor.
3. **Debugging & Quality Checks:** Caught and resolved issues caught by TypeScript and build checks — including `@types/express` version alignment (v4 vs v5), Tailwind v3 utility class compatibility (`shadow-sm` / `backdrop-blur-sm`), and `seed.ts` relative import paths.

### Reflection on AI Impact
Using AI inside a strict Red-Green-Refactor loop sped up boilerplate and repetitive test scaffolding significantly while keeping architectural ownership in my hands. Writing and verifying real integration tests against MongoDB Atlas before every implementation step prevented silent regressions and ensured I understood every endpoint, error status code, and concurrency guard in the codebase.
