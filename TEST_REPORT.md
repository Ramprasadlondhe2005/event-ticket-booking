# Test Execution & Coverage Report

**Project:** StagePass — Event Ticket Booking System  
**Test Runners:** Vitest + Supertest (Backend integration against MongoDB) · Vitest + React Testing Library + jsdom (Frontend)

---

## Summary

| Suite | Command | Test Files | Total Tests | Passed | Failed |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Backend API & DB Integration** | `cd backend && npm run test:coverage` | 4 | 40 | 40 | 0 |
| **Frontend Components & Pages** | `cd frontend && npm test` | 1 | 14 | 14 | 0 |
| **Total** | | **5** | **54** | **54** | **0** |

---

## Backend Test Coverage (`v8`)

Measured from `cd backend && npm run test:coverage` against a live MongoDB database (`event_booking_test`):

| Module / File | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **92.93%** | **79.19%** | **98.18%** | **92.93%** |
| `src/app.ts` | 100% | 100% | 100% | 100% |
| `src/config/database.ts` | 92.30% | 50.00% | 100% | 92.30% |
| `src/config/env.ts` | 86.95% | 10.00% | 100% | 86.95% |
| `src/errors/AppError.ts` | 100% | 100% | 100% | 100% |
| `src/middleware/authMiddleware.ts` | 88.88% | 83.33% | 100% | 88.88% |
| `src/middleware/validateObjectId.ts` | 100% | 100% | 100% | 100% |
| `src/modules/auth/*` | 98.63% | 95.83% | 100% | 98.63% |
| `src/modules/events/*` | 95.22% | 83.05% | 94.11% | 95.22% |
| `src/modules/bookings/*` | 95.02% | 85.29% | 100% | 95.02% |
| `src/utils/asyncHandler.ts` | 100% | 100% | 100% | 100% |

---

## Verified Scenarios

### 1. Health & Routing (`tests/health.test.ts` — 2 tests)
- `GET /api/health` returns `200` with `{ status: "ok", database: "connected" }`
- Unknown endpoints return structured `404` JSON error

### 2. Authentication & RBAC (`tests/auth.test.ts` — 12 tests)
- Registration normalizes email, hashes password with bcrypt, returns JWT without leaking `passwordHash`
- Rejects duplicate emails regardless of casing (`409 Conflict`)
- Rejects malformed emails / short passwords (`400 Bad Request`)
- Prevents role privilege escalation via client-supplied `role: "admin"`, while supporting valid `adminInviteCode` (`201`) and rejecting invalid invite codes (`403`)
- Login validates credentials (`200`) and rejects wrong password / unknown email (`401`)
- Auth middleware rejects missing or tampered Bearer tokens (`401`) and resolves `GET /api/auth/me` (`200`)

### 3. Events & Search (`tests/events.test.ts` — 15 tests)
- Rejects unauthenticated access (`401`) and non-admin write operations (`403`)
- Admin event creation enforces required fields (`400`) and case-insensitive unique `eventCode` (`409`)
- `GET /api/events` returns upcoming events only, sorted soonest first; `?includePast=true` restricted to admins
- `GET /api/events/search` filters by `name`, `venue`, `category`, price range (`minPrice`/`maxPrice`), date range (`startDate`/`endDate`), and keyword `q`
- `PUT /api/events/:id` preserves own `eventCode` while blocking collisions with other events (`409`)
- `DELETE /api/events/:id` deletes cleanly and returns `404` on missing records / `400` on invalid ObjectIds

### 4. Bookings, Add-Seats & Cancellation (`tests/bookings.test.ts` — 11 tests)
- Books tickets atomically, decrements `seatsAvailable`, and snapshots `totalPrice` at booking time (immune to later price edits)
- Rejects `0`, negative, decimal, or non-numeric ticket values (`400`) without altering seat inventory
- Rejects overbooking (`409`) and past events (`400`) without altering seat inventory
- Concurrency guard verified: simultaneous bookings competing for limited seats never overbook
- Admin `POST /api/events/:id/add-seats` enforces integer `>= 1` and admin role
- `GET /api/bookings/me` isolates results per authenticated user with populated event metadata
- `POST /api/bookings/:id/cancel` enforces owner-only permission (blocking even admins on others' bookings), blocks post-start cancellations, restores seats once, and prevents concurrent double-cancellations

### 5. Frontend SPA (`src/tests/AppComponents.test.tsx` — 14 tests)
- `SplashScreen` & `LandingPage`: animated splash intro on page load, skip button, timer auto-dismiss, and unauthenticated `/` hero landing page with `/login` & `/register` CTAs
- `EventCard`: active booking action, disabled `"Sold Out"` state (`seatsAvailable === 0`), disabled `"Event Started"` state (past date)
- `BookingModal`: live total price formatting (`₹1,500`) and ticket submission
- `EventsDashboard`: filter form submission (`q` + `category`), one-click category quick-filter pills, and price/seat sorting
- `MyBookingsPage`: `"Cancel Booking"` button shown exclusively on confirmed upcoming bookings, plus `"View Pass"` E-Ticket modal
- `AdminPanel`: summary metrics cards, `"+ Seats"` modal submission, and event delete confirmation dialog
- `AuthPage`: account registration switches cleanly to Sign In without auto-entering the dashboard
