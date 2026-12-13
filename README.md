# Moment — Event Ticket Booking

Moment is a full-stack event discovery and ticket booking application. Customers can find upcoming events, filter by event details, book tickets and manage cancellations. Event organizers can create and manage their own events and add seats through an admin dashboard.

## Features

- Customer and admin registration and login with JWT authentication.
- Browse upcoming events and search by name, venue, category, date range and ticket price.
- Ticket prices and booking totals are displayed in Indian rupees (INR, ₹); booking totals preserve the ticket price at the time of booking.
- View personal bookings and cancel eligible bookings before the event starts.
- Admin dashboard to create, edit and delete owned events, and add seats.
- Unique event codes, whole-number seat counts and booking validation.
- Responsive interface with event imagery and reduced scrolling on auth screens.

Admin is an account type available during registration; the app does not require an invitation code.

## Technology

- **Frontend:** React, TypeScript, React Router, Tailwind CSS, Vite.
- **Backend:** Node.js, TypeScript, Express.
- **Database:** MongoDB with Mongoose.
- **Authentication:** JWT bearer tokens and bcrypt password hashing.
- **Testing:** Vitest and Testing Library for the frontend; Jest and Supertest for the backend.

## Screenshots

### Home

![Moment home page](screenshots/homepage.png)

### Event discovery

![Event discovery page](screenshots/events.png)

### Customer event booking

![Signed-in customer event discovery with ticket booking controls](screenshots/events-booking.png)

### Login

![Login page](screenshots/login.png)

### Registration

![Registration page](screenshots/register.png)

### Customer bookings

![Customer bookings page](screenshots/customer-bookings.png)

### Admin dashboard

![Admin dashboard](screenshots/admin-dashboard.png)

### Admin event management

![Admin event management page](screenshots/admin-events.png)

### Admin edit-event dialog

![Admin edit-event dialog](screenshots/admin-edit-event-modal.png)

### Admin add-event dialog

![Admin add-event dialog](screenshots/admin-add-event-modal.png)

### Admin add-seats workflow

![Admin add-seats form](screenshots/admin-add-seats.png)

The authenticated screenshots use a temporary local demo session and sample API responses to show customer and admin views. No real user accounts or bookings were created to capture them.

## Run locally

### Prerequisites

- Node.js **20.19+** or **22.12+** and npm.
- MongoDB running locally or a MongoDB connection string.

### 1. Configure and run the backend

From the repository root, copy the example environment file and set a private JWT secret:

```sh
cp backend/.env.example backend/.env
```

Set the following values in `backend/.env`:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/event_ticket_booking
JWT_SECRET=replace-with-a-long-random-secret
```

Install dependencies and start the API:

```sh
cd backend
npm install
npm run dev
```

The API listens on `http://localhost:5000`. Its health endpoint is `GET /api/health`.

### 2. Configure and run the frontend

In a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Vite serves the application at `http://localhost:5173`. The frontend defaults to the API at `http://localhost:5000`. To use another API URL, create `frontend/.env.local`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

### Production builds

Build the backend from `backend/`:

```sh
npm run build
npm start
```

Build the frontend from `frontend/`:

```sh
npm run build
npm run preview
```

When deploying the frontend as a Render Static Site, set the root directory to
`frontend`, the build command to `npm install && npm run build`, and the publish
directory to `dist`. The `public/_redirects` file rewrites client-side routes to
`index.html`, so refreshing a route such as `/events` or `/admin` loads the app
instead of returning a 404.

## API overview

Protected endpoints require `Authorization: Bearer <token>`. Admin event-management endpoints require an admin account; booking endpoints require a customer account.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a customer or admin account |
| `POST` | `/api/auth/login` | Log in and receive a JWT |
| `GET` | `/api/events` | List upcoming events |
| `GET` | `/api/events/search` | Search upcoming events by supported filters |
| `GET` | `/api/events/mine` | List events owned by the authenticated admin |
| `POST` | `/api/events` | Create an event (admin) |
| `PUT` | `/api/events/:id` | Update an owned event (admin) |
| `DELETE` | `/api/events/:id` | Delete an owned event (admin) |
| `POST` | `/api/events/:id/add-seats` | Add seats to an owned event (admin) |
| `POST` | `/api/events/:id/book` | Book tickets for a future event (customer) |
| `GET` | `/api/bookings/me` | List the authenticated user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Cancel an eligible booking |

Search filters are passed as query parameters: `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice` and `maxPrice`. Ticket prices and price filter values are amounts in INR.

## Tests and build report

The following results were verified on **December 13, 2026**:

| Area | Command | Result |
| --- | --- | --- |
| Backend | `npm test` (run in `backend/`) | 12 suites passed; 123 tests passed |
| Backend | `npm run build` (run in `backend/`) | Passed |
| Frontend | `npm test` (run in `frontend/`) | 7 test files passed; 38 tests passed |
| Frontend | `npm run lint` (run in `frontend/`) | Passed |
| Frontend | `npm run build` (run in `frontend/`) | Passed |

Backend integration tests use a separate MongoDB database. Before running them, create `backend/.env.test` with a `MONGO_URI_TEST` connection string whose database name includes `test` and is not just `test`, for example:

```dotenv
MONGO_URI_TEST=mongodb://127.0.0.1:27017/event_ticket_booking_test
```

Then run `npm test` from `backend/`. The tests refuse to run against a database that does not meet the dedicated test-database name check.

## My AI Usage

### Tool used

I used **GitHub Copilot** in VS Code as an AI coding assistant during development.

### How I used it

Copilot helped generate boilerplate and much of the application code, and supported implementation across the frontend, backend, and tests. I gave it the overall approach and described how I wanted the application and its user flows to work. I also directed the UI structure and visual design rather than asking it to make those product decisions independently.

I used Copilot as part of the testing work as well. It helped with writing and working through tests, while I also ran tests myself and checked the results. I identified the edge cases the application needed to handle and used those to guide implementation and verification.

### My contribution and review

I remained responsible for setting the direction of the project: defining the application flow, choosing the UI structure, and identifying the important edge cases. After Copilot generated code, I reviewed it and made minor changes manually. I also ran the test suites and build checks to verify the result rather than treating generated code as automatically correct.

### Reflection

Copilot helped me move faster on repetitive setup and implementation work, leaving more time to focus on the intended experience and the behaviors the app needed to support. The quality of the result still depended on the context and direction I provided, and on reviewing and testing the generated code. I found it most useful as a development assistant, with me guiding decisions and checking the final behavior.

Using Copilot helped speed up boilerplate and implementation while I remained responsible for the direction, flow, UI decisions, edge cases and final verification.
