# Test Report — StagePass Event Ticket Booking System

## Summary

Both the backend REST API and frontend React SPA are verified with automated Vitest suites running against real file-backed SQLite databases (for backend integration tests) and mocked fetch contracts (for frontend component/flow tests).

| Suite | Framework | Test Files | Tests Passed | Status |
| --- | --- | --- | --- | --- |
| Backend API (`backend/`) | Vitest + Supertest + `node:sqlite` | 3 (`auth`, `events`, `bookings`) | 24 / 24 | **PASS** |
| Frontend SPA (`frontend/`) | Vitest + Testing Library + jsdom | 1 (`App.test.tsx`) | 3 / 3 | **PASS** |
| **Total** | | **4** | **27 / 27** | **PASS** |

---

## Backend Coverage Report (`vitest run --coverage`)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| **All files** | **91.01%** | **77.98%** | **98.48%** | **91.01%** |
| `src/app.ts` | 95.55% | 33.33% | 100.00% | 95.55% |
| `src/db/database.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/errors/AppError.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/middleware/auth.ts` | 84.21% | 83.33% | 100.00% | 84.21% |
| `src/middleware/errorHandler.ts` | 47.05% | 25.00% | 100.00% | 47.05% |
| `src/repositories/userRepository.ts` | 100.00% | 80.00% | 100.00% | 100.00% |
| `src/repositories/eventRepository.ts` | 96.64% | 72.09% | 100.00% | 96.64% |
| `src/repositories/bookingRepository.ts` | 100.00% | 90.90% | 100.00% | 100.00% |
| `src/routes/authRoutes.ts` | 94.28% | 88.88% | 100.00% | 94.28% |
| `src/routes/eventRoutes.ts` | 94.00% | 83.33% | 100.00% | 94.00% |
| `src/routes/bookingRoutes.ts` | 92.59% | 80.00% | 100.00% | 92.59% |
| `src/services/authService.ts` | 97.33% | 92.30% | 100.00% | 97.33% |
| `src/services/eventService.ts` | 85.22% | 78.12% | 100.00% | 85.22% |
| `src/services/bookingService.ts` | 81.65% | 70.00% | 100.00% | 81.65% |
| `src/validators/schemas.ts` | 98.03% | 81.25% | 100.00% | 98.03% |

---

## Verified Business Rules & Edge Cases

1. **Authentication & Security (`tests/auth.test.ts` — 8 tests)**
   - Registers users with bcrypt-hashed passwords (`passwordHash` never exposed in API responses).
   - Rejects duplicate emails case-insensitively with `409 Conflict`.
   - Prevents privilege escalation by ignoring `role: "admin"` on public `POST /api/auth/register`.
   - Enforces JWT authentication (`401 Unauthorized` when missing or malformed).
2. **Events CRUD, RBAC & Search (`tests/events.test.ts` — 8 tests)**
   - Protects `GET /api/events` behind JWT authentication.
   - Restricts `POST`, `PUT`, `DELETE /api/events` to `admin` role (`403 Forbidden` for standard users).
   - Enforces case-insensitive unique `eventCode` on both create and update (`409 Conflict`).
   - Returns only upcoming events sorted chronologically on `GET /api/events`.
   - Filters by `name`, `venue`, `category`, `dateFrom`/`dateTo`, and `minPrice`/`maxPrice`.
3. **Bookings, Transactions & Seat Management (`tests/bookings.test.ts` — 8 tests)**
   - Snapshots `totalPrice` at time of booking (`ticketPrice * tickets`) and decrements `seatsAvailable` atomically inside SQLite `BEGIN IMMEDIATE` transactions.
   - Rejects `0`, negative, decimal (`1.5`), string, or `null` ticket counts with `400` without modifying seats.
   - Rejects bookings exceeding `seatsAvailable` (`409 Conflict`) and bookings for past events (`400 Bad Request`).
   - Restricts `POST /api/events/:id/add-seats` to `admin` role (`403` for non-admin).
   - Restricts `POST /api/bookings/:id/cancel` strictly to the booking owner, before event start time, restores seats atomically, and rejects double-cancellation (`409 Conflict`).
4. **Frontend UI & User Flows (`frontend/src/tests/App.test.tsx` — 3 tests)**
   - Renders unauthenticated Sign In / Create Account view with demo quick-access buttons.
   - Displays upcoming events after sign-in, disables the booking button for sold-out events, and completes a multi-ticket booking flow.
   - Renders Admin controls (`Create Event`, `Edit`, `Seats`, `Delete`) when signed in as an admin user.
