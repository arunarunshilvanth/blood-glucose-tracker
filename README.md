# Sweety — Blood Glucose Tracking Application

Sweety is a full-stack web application that helps users record, manage and analyse their blood glucose readings through daily, month-to-date and monthly reports.

Developed as part of the Kenpath Junior Full Stack Developer – JavaScript & AI technical assessment.

## Features

### Authentication

- User registration with name, email and password.
- Secure login and logout.
- Password hashing using bcrypt.
- JWT authentication using HTTP-only cookies.
- Protected dashboard and API routes.
- Users can access and modify only their own readings.

### Glucose Management

- Add, view, edit and delete glucose readings.
- Record readings using four measurement slots:
  - Morning (fasting)
  - After breakfast
  - After lunch
  - After dinner
- Accept whole-number glucose values between 40 and 600 mg/dL.
- Prevent future dates.
- Prevent duplicate measurement slots for the same date.
- Allow a maximum of four readings per user per day.
- Display clear validation and error messages.

### Reports

- **Daily:** Readings and measurement slots for the selected date.
- **Month-to-date:** Readings from the first day of the selected month through the selected date.
- **Monthly:** Readings from the entire previous calendar month.

Each report displays:

- Total number of readings.
- Highest glucose value.
- Lowest glucose value.
- Average glucose value rounded to one decimal place.
- Glucose trend chart.
- Friendly empty states when readings are unavailable.

## Technology Stack

| Layer                   | Technology                     |
| ----------------------- | ------------------------------ |
| Frontend                | React, Vite                    |
| Styling                 | Tailwind CSS                   |
| Routing                 | React Router                   |
| Charts                  | Recharts                       |
| Icons                   | Lucide React                   |
| Backend                 | Node.js, Express.js            |
| Database                | PostgreSQL 17                  |
| Authentication          | JWT, HTTP-only cookies, bcrypt |
| Backend testing         | Jest, Supertest                |
| Frontend logic testing  | Node.js Test Runner            |
| Database infrastructure | Docker Compose                 |
| Version control         | Git                            |

## Architecture

```text
React Frontend
      |
      | HTTP / REST API
      | JSON + Authentication Cookie
      |
Express Backend
      |
      | Authentication Middleware
      | Input Validation
      | Controllers
      |
PostgreSQL Database
```

The frontend handles user interaction, report filtering, statistics and visualisation.

The backend handles authentication, input validation, database operations and user data isolation.

PostgreSQL provides persistent storage and database-level constraints.

## Project Structure

```text
Sweety/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   ├── tests/
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── database/
│   │   │   ├── schema.sql
│   │   │   ├── migration_001.sql
│   │   │   └── seed.js
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
├── .env.example
├── .gitignore
├── compose.yaml
└── README.md
```

## Local Installation

### Prerequisites

- Node.js 24 LTS recommended
- npm
- Git
- Docker with Docker Compose

The following instructions use PowerShell on Windows.

### 1. Clone the repository

Clone this repository using the GitHub repository URL and open the project directory.

```powershell
git clone https://github.com/arunarunshilvanth/blood-glucose-tracker.git
cd blood-glucose-tracker
```

### 2. Configure environment variables

From the project root:

```powershell
Copy-Item .env.example .env
```

Open `.env` and replace the placeholder values with your own database password and JWT secret.

```env
DB_PASSWORD=your_database_password
JWT_SECRET=your_long_random_secret
PORT=5000
NODE_ENV=development
```

A random JWT secret can be generated using:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit the actual `.env` file.

### 3. Start PostgreSQL

From the project root:

```powershell
docker compose up -d
docker compose ps
```

Database configuration:

| Setting  | Value                 |
| -------- | --------------------- |
| Database | sweety_db             |
| Username | sweety_user           |
| Host     | 127.0.0.1             |
| Port     | 5433                  |
| Password | DB_PASSWORD from .env |

### 4. Initialise the database

After PostgreSQL is ready, run the following command from the project root:

```powershell
Get-Content -Raw server/src/database/schema.sql | docker exec -i sweety-postgres psql -U sweety_user -d sweety_db -v ON_ERROR_STOP=1
```

The schema creates the users and readings tables with the required database constraints.

For a fresh installation, only `schema.sql` is required. The migration file is retained for upgrading the earlier development schema.

### 5. Install backend dependencies

```powershell
cd server
npm ci
```

### 6. Seed demo data

From the server directory:

```powershell
node src/database/seed.js
```

This creates a demo account and sample readings for the daily, month-to-date and previous-month reports.

The script can be executed repeatedly without inserting duplicate measurement slots.

### 7. Start the backend

```powershell
npm start
```

Backend URL:

http://localhost:5000

Keep this terminal running.

### 8. Install and start the frontend

Open a second terminal in the project root.

```powershell
cd client
npm ci
npm run dev
```

Frontend URL:

http://localhost:5173

Open this URL in your browser.

## Demo Account

| Field    | Value            |
| -------- | ---------------- |
| Email    | demo@example.com |
| Password | SweetyDemo123!   |

These credentials are intentionally provided for local demonstration and evaluation only.

The seed script generates sample dates relative to the current date so that the reports can be tested after installation.

## REST API Endpoints

### Authentication

| Method | Endpoint           | Authentication required |
| ------ | ------------------ | ----------------------- |
| POST   | /api/auth/register | No                      |
| POST   | /api/auth/login    | No                      |
| GET    | /api/auth/me       | Yes                     |
| POST   | /api/auth/logout   | No                      |

### Glucose Readings

| Method | Endpoint          | Description                      |
| ------ | ----------------- | -------------------------------- |
| GET    | /api/readings     | Retrieve current user's readings |
| POST   | /api/readings     | Create a reading                 |
| PUT    | /api/readings/:id | Update a reading                 |
| DELETE | /api/readings/:id | Delete a reading                 |

All glucose reading endpoints require authentication.

### Example Reading Request

```json
{
  "glucose_value": 120,
  "reading_date": "2026-12-01",
  "slot": "Morning (fasting)"
}
```

The reading date must not be later than the current date.

## Database Design

### Users

| Column        | Description                |
| ------------- | -------------------------- |
| id            | Primary key                |
| name          | User's name                |
| email         | Unique email address       |
| password_hash | Hashed password            |
| created_at    | Account creation timestamp |

### Readings

| Column        | Description                             |
| ------------- | --------------------------------------- |
| id            | Primary key                             |
| user_id       | Foreign key referencing users           |
| glucose_value | Integer between 40 and 600              |
| reading_date  | Measurement date                        |
| slot          | One of four permitted measurement slots |
| created_at    | Record creation timestamp               |

A unique constraint on `user_id`, `reading_date` and `slot` prevents duplicate measurement slots.

Together with the four permitted slots, this enforces a maximum of four readings per user per day.

## Validation and Security

- Frontend and backend input validation.
- Database-level glucose range constraints.
- Database-level measurement slot constraints.
- Unique daily measurement slots.
- Password hashing with bcrypt.
- JWT authentication with token expiration.
- HTTP-only authentication cookies.
- Parameterised SQL queries.
- User-specific database queries for reading operations.
- Environment-based secret management.
- Restricted local development CORS configuration.
- Automatic login redirection when protected requests return HTTP 401.
- Central JSON API error handling and request body size limits.
- Safe handling of unexpected non-JSON API responses.
- Concurrent duplicate-reading prevention through database constraints.

## Automated Testing

The application has 117 passing automated tests from the local development test run.

### Backend Integration Tests

Ensure PostgreSQL is running and the database schema has been initialised.

From the server directory:

```powershell
npm test -- --runInBand --verbose
```

| Test category | Passed |
| --- | ---: |
| Authentication | 4 |
| Registration and authentication validation | 14 |
| Create readings and validation | 25 |
| Update readings | 4 |
| User data isolation | 5 |
| Delete operations | 3 |
| Logout | 2 |
| Additional validation and concurrency | 12 |
| JWT security | 15 |
| Central API error handling | 3 |
| **Total** | **87** |

Backend tests use the real Express application and PostgreSQL database. Temporary test accounts are created and cleaned up after execution.

### Frontend Report Logic Tests

From the client directory:

```powershell
node --test tests/glucoseAnalytics.test.js tests/timezone.test.js
```

| Category                     | Passed |
| ---------------------------- | -----: |
| Daily reports                |      4 |
| Month-to-date reports        |      3 |
| Monthly reports              |      3 |
| Calendar edge cases          |      3 |
| Empty reports and statistics |      4 |
| Additional report boundary tests | 8 |
| IST midnight tests | 2 |
| **Total** | **27** |

These tests verify report calculations, date boundaries, leap years, empty datasets and average rounding.

### Test Summary

| Test type             | Passed | Failed |
| --------------------- | -----: | -----: |
| Backend integration   |     87 |      0 |
| Frontend report logic |     27 |      0 |
| Browser end-to-end    |      3 |      0 |
| **Total**             | **117** | **0** |

Frontend logic tests do not replace browser-based end-to-end testing.

### Code Quality and Production Build

From the client directory:

```powershell
npm run lint
npm run build
```

## Browser End-to-End Testing

Playwright verifies authentication, reports, validation,
CRUD operations, persistence and protected routes.

Start PostgreSQL, the backend and frontend before testing.

From the client directory:

```powershell
npx playwright install chromium
npx playwright test e2e/sweety.spec.js --headed --workers=1 --reporter=list
```

Results: 3 browser scenarios passed, including redirection when authentication becomes invalid.

The browser tests require the seeded demo account for login verification.

Report tests create an independent account with fixed historical
readings, so report assertions do not depend on the demo dataset.

Browser tests create temporary accounts that remain in the local
development database.

Generated test screenshots are saved under
client/test-results/screenshots and excluded from Git.

The committed application screenshots are preserved separately.

## Application Screenshots

### Daily Report

![Daily Report](client/screenshots/01-daily-report.png)

### Month-to-Date Report

![MTD Report](client/screenshots/02-month-to-date-report.png)

### Previous Month Report

![Monthly Report](client/screenshots/03-previous-month-report.png)

### Empty Report

![Empty Report](client/screenshots/04-empty-report.png)

### Validation Error

![Validation Error](client/screenshots/05-validation-error.png)

### Edit Reading

![Edit Reading](client/screenshots/06-edit-reading.png)

## Notes

### Assumptions

- All glucose measurements are recorded in mg/dL.
- Calendar dates follow the Asia/Kolkata time zone.
- Each user can record one reading per measurement slot per day.
- Monthly reports represent the entire previous calendar month.
- Month-to-date reports include readings through the selected date.
- Reports are calculated on the frontend using the authenticated user's readings.
- Docker provides a consistent PostgreSQL development environment.
- The application is intended for glucose tracking, not medical diagnosis.

### Improvements With More Time

- Add pagination for large reading histories.
- Introduce a separate database for automated integration tests.
- Add proactive session expiry detection and authentication rate limiting.
- Add configurable frontend and backend URLs.
- Expand accessibility and cross-browser testing.
- Add continuous integration to automatically run tests and builds.
- Optimise frontend bundle size.
- Add production deployment configuration with HTTPS.



### Dependency Audit

- Backend production dependencies: 0 reported vulnerabilities.
- Frontend dependencies: 0 reported vulnerabilities.
- Backend development dependencies: 19 moderate vulnerabilities
  associated with Jest, Nodemon and their indirect dependencies.
- Forced dependency changes were avoided to preserve the tested
  application configuration.
