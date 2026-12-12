# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)**, featuring a RESTful TypeScript + Express API backed by a persistent file-based SQLite database (`node:sqlite`), JWT role-based authentication, transactional seat inventory protection, and a responsive React + Tailwind CSS single-page application.

![StagePass Upcoming Events Dashboard](docs/screenshots/events-dashboard.png)

---

## Key Features

### Backend API (`backend/`)
- **Persistent SQLite Database (`node:sqlite`)**: File-backed relational database (`backend/data/event_booking.db`) with WAL mode, foreign-key constraints, and `BEGIN IMMEDIATE` write transactions.
- **JWT Authentication & Role-Based Access Control (RBAC)**:
  - `POST /api/auth/register` & `POST /api/auth/login` with `bcryptjs` password hashing and signed JWTs.
  - Public registration always provisions standard `'user'` accounts (preventing privilege escalation).
  - Protected routes require a valid `Bearer` JWT; administrative endpoints enforce `role === 'admin'`.
- **Event Management & Search**:
  - `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id` (Admin only).
  - Case-insensitive unique `eventCode` enforcement (`409 Conflict` on duplicates).
  - `GET /api/events` lists upcoming events chronologically.
  - `GET /api/events/search` filters by `q`, `name`, `venue`, `category`, date range (`dateFrom`/`dateTo` or `startDate`/`endDate`), and price range (`minPrice`/`maxPrice`).
- **Transactional Ticket Bookings & Cancellations**:
  - `POST /api/events/:id/book` atomically validates whole-number ticket counts (`>= 1`), rejects past/started events, prevents overselling (`seatsAvailable`), snapshots `totalPrice` at booking time, and decrements available seats.
  - `POST /api/events/:id/add-seats` (Admin only) atomically adds seat capacity.
  - `GET /api/bookings/me` lists the authenticated user's bookings with event metadata.
  - `POST /api/bookings/:id/cancel` allows only the booking owner to cancel before the event starts, atomically restoring seats and preventing double-cancellation.

### Frontend SPA (`frontend/`)
- Built with **React 19, TypeScript, Vite, and Tailwind CSS v4**.
- **Auth View**: Sign In / Create Account tabs plus instant one-click **Demo User** and **Demo Admin** sign-in buttons.
- **Upcoming Events Dashboard**: Live event counters, category filter chips, multi-criteria search drawer (venue, date range, price range), and responsive event cards with disabled states for sold-out or started events.
- **Ticket Reservation Modal**: Live quantity stepper, itemized total calculation, and confirmation code receipt (`TKT-XXXXXX`).
- **My Bookings View**: Status filtering (`All`, `Confirmed`, `Cancelled`), locked price summary, and two-step cancellation confirmation.
- **Admin Controls**: Create, Edit, Delete events and Add Seats directly from the UI.

![StagePass Admin View & Seat Management](docs/screenshots/admin-view.png)

---

## Project Structure

```text
event-ticket-booking-system/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment configuration
│   │   ├── db/              # SQLite schema, transactions, and seed script
│   │   ├── errors/          # Typed domain HTTP error classes
│   │   ├── middleware/      # JWT auth, RBAC, and global error handler
│   │   ├── repositories/    # SQLite data access layer (User, Event, Booking)
│   │   ├── routes/          # Express routers (/api/auth, /api/events, /api/bookings)
│   │   ├── services/        # Business rules & transactional orchestration
│   │   ├── validators/      # Zod request schemas & normalizers
│   │   ├── app.ts           # Express app factory
│   │   └── server.ts        # HTTP server entry point
│   └── tests/               # Vitest + Supertest integration & business-rule tests
├── frontend/
│   └── src/
│       ├── api/             # Typed fetch API client
│       ├── components/      # Auth, Dashboard, Modals, Bookings UI
│       ├── context/         # JWT AuthContext
│       ├── tests/           # Vitest + Testing Library SPA tests
│       └── utils/           # Formatting & category styling helpers
├── docs/
│   ├── screenshots/         # Captured application screenshots
│   └── test-report.md       # Detailed test & coverage summary
├── prompts/                 # Raw AI session transcripts (per deliverable policy)
└── package.json             # Root scripts to run/test/build full stack
```

---

## Local Setup & Running the Application

### Prerequisites
- **Node.js v22.5+ / v24+** (uses built-in `node:sqlite`)
- **npm v10+**

### 1. Install Dependencies
From the repository root:
```bash
npm run install:all
```

### 2. Run Both Backend and Frontend Locally
From the repository root:
```bash
npm run dev
```
- **Backend API**: `http://localhost:4000` (auto-creates and seeds `backend/data/event_booking.db` on first startup)
- **Frontend SPA**: `http://localhost:5173` (proxies `/api` requests to `http://localhost:4000`)

Alternatively, run them in separate terminals:
```bash
# Terminal 1 (Backend)
npm --prefix backend run dev

# Terminal 2 (Frontend)
npm --prefix frontend run dev
```

### Demo Accounts (Auto-Seeded)
| Role | Email | Password |
| --- | --- | --- |
| **User** | `alex@stagepass.io` | `User@123!` |
| **Admin** | `admin@stagepass.io` | `Admin@123!` |

---

## API Endpoints Reference

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new standard user account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Protected | Get logged-in user profile |
| `GET` | `/api/events` | Protected | List all upcoming events |
| `GET` | `/api/events/search` | Protected | Filter by `q`, `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| `GET` | `/api/events/:id` | Protected | Get single event details |
| `POST` | `/api/events` | Admin | Create a new event (unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book `{ "tickets": N }` seats atomically |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ "seats": N }` seats to an event |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Owner | Cancel booking before start time and restore seats |

---

## Running Tests & Coverage

Run all backend and frontend tests from the root:
```bash
npm test
```

Run backend tests with V8 coverage:
```bash
npm --prefix backend run test:coverage
```

See [docs/test-report.md](docs/test-report.md) for the full test matrix and coverage breakdown (**27/27 tests passing**, **91.01% backend statement coverage**).

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)** — AI coding assistant used inside the local IDE workspace for architecture planning, TDD test authoring, backend/frontend implementation, and live browser verification.

### How I Used AI
1. **Architecture & Schema Design**: Used the AI assistant to design a clean layered architecture (`routes -> services -> repositories -> SQLite`) with `BEGIN IMMEDIATE` transactions to prevent overselling and enforce every business rule cleanly.
2. **Test-Driven Development (Red-Green-Refactor)**: Wrote failing Supertest integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) first to lock down edge cases (case-insensitive duplicate `eventCode`, decimal/zero ticket rejection, booking price snapshots, ownership-only cancellation, and past-event blocks), committed the Red phases, and then implemented the services and routes to turn the suites green.
3. **Frontend Component Implementation**: Generated the React + Tailwind CSS v4 SPA components (`AuthView`, `EventCard`, `SearchFilters`, `BookingModal`, `MyBookingsView`, and Admin modals) and Testing Library verification tests.
4. **Live Browser Verification & Bug Discovery**: Used an automated browser verification pass against the running app (`localhost:5173`) to exercise user and admin workflows end-to-end, which caught a subtle UX state bug where signing out from "My Bookings" retained the active tab on re-login — fixed immediately in `App.tsx`.

### Reflection on Workflow Impact
Using AI in a structured TDD loop significantly accelerated boilerplate creation (repositories, Zod validators, Tailwind modal states) while keeping correctness anchored by automated tests written before implementation. Reviewing every TypeScript compiler check, test output, and live browser interaction ensured that all generated code adhered to strict business rules, security boundaries (preventing public admin self-registration), and responsive UI polish.
