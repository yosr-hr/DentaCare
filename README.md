# DentaCare

DentaCare is a web application for coordinating the everyday work of a dental clinic. It gives administrators, receptionists, and dentists role-specific tools to manage patient information, appointments, treatment records, and clinic activity in one place.

## Main features

### Admin

- Review clinic activity and database-backed overview statistics.
- Manage patients, dentist accounts, and appointments.
- Maintain the active treatment catalog.
- Review payment records and financial reports. Billing is read-only; payment collection and refunds are not implemented.

### Receptionist

- View today's schedule, upcoming appointments, and patient activity.
- Register, search, and update patients, and review their appointment history.
- Schedule and manage appointments, including rescheduling, status updates, and cancellations.

### Dentist

- View a dentist-specific dashboard, assigned patients, and appointments.
- Review a patient's performed-treatment history and record new performed treatments.

Performed patient treatments are stored separately from treatments selected for an appointment. The app also retains a separate clinical-record system in the backend; the Dentist workspace uses the simpler patient-treatment workflow.

## Technologies

- **Frontend:** React, TypeScript, Vite, Material UI, React Router, and Keycloak JS.
- **Backend:** Node.js, Express, PostgreSQL's `pg` client, and `jose` for JWT verification.
- **Database and identity provider:** PostgreSQL and Keycloak, run locally with Docker Compose.
- **Code quality:** TypeScript, ESLint, and Vite production builds.

## Application architecture

The React application provides the role-specific pages and calls the Express API with Keycloak access tokens. The API verifies token signatures and issuer, applies role checks to protected routes, and follows a routes, controllers, services, and PostgreSQL structure. Dentist-specific patient, appointment, and performed-treatment access is scoped in backend services using the authenticated identity.

PostgreSQL stores patients, dentists, appointments, the treatment catalog, appointment treatment selections, payments, and performed patient treatments. `treatments` is the catalog; `appointment_treatments` records treatment selections associated with appointments; `patient_treatments` records treatments performed for a patient. These are distinct from the separate `clinical_records` and `clinical_record_treatments` tables.

## Project structure

```text
.
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       └── utils/
├── database/
│   ├── init/
│   └── schema/
├── frontend/
│   └── src/
│       ├── components/
│       ├── config/
│       ├── context/
│       ├── pages/
│       └── services/
├── docker-compose.yml
└── README.md
```

## Getting started

### Prerequisites

- Node.js and npm.
- Docker Desktop or Docker Engine with the Compose plugin.
- A Keycloak realm configured as described in [Authentication and authorization](#authentication-and-authorization).

### Configure the environment

Create a root `.env` file. Docker Compose and the backend load settings from this file. Use your own strong values; do not commit the file.

```dotenv
POSTGRES_SUPERUSER=postgres
POSTGRES_SUPERUSER_PASSWORD=<choose-a-strong-password>
KEYCLOAK_DB_PASSWORD=<choose-a-strong-password>
DENTACARE_DB_PASSWORD=<choose-a-strong-password>
KEYCLOAK_ADMIN=admin
KEYCLOAK_ADMIN_PASSWORD=<choose-a-strong-password>
PORT=5000

# Optional: required for Admin dentist account provisioning through Keycloak
KEYCLOAK_ADMIN_CLIENT_ID=<keycloak-service-client-id>
KEYCLOAK_ADMIN_CLIENT_SECRET=<keycloak-service-client-secret>
KEYCLOAK_ADMIN_EMAIL_CLIENT_ID=<keycloak-email-client-id>
KEYCLOAK_ADMIN_REDIRECT_URI=http://localhost:5173
```

The Compose file defaults `POSTGRES_SUPERUSER` to `postgres` and `KEYCLOAK_ADMIN` to `admin`; the other database/bootstrap passwords shown above are required. The backend requires `DENTACARE_DB_PASSWORD`. The optional Keycloak service-client settings support Admin dentist account provisioning and related email setup.

### Start the services and application

Start the containers:

```powershell
docker compose up -d
```

Apply the SQL files in `database/schema/` in order, and only when their objects are not already present: `01-create-tables.sql`, `02-create-clinical-records.sql`, then `03-create-patient-treatments.sql`. These files are manual schema changes, not automatically applied by Compose. Check the target database before applying them; the detailed checks and commands are in [Database setup and manual migrations](database/README.md). Do not reset or delete the PostgreSQL volume to apply a migration.

Install dependencies and run the backend:

```powershell
cd backend
npm ci
npm run dev
```

In another terminal, run the frontend:

```powershell
cd frontend
npm ci
npm run dev
```

The frontend is served at `http://localhost:5173`, the API at `http://localhost:5000`, Keycloak at `http://localhost:8080`, and PostgreSQL is exposed to the host on port `5433`.

> **Current Compose caveat:** `docker-compose.yml` configures Keycloak to connect to `postgres:5433`. Inside the Compose network, PostgreSQL listens on port `5432`; `5433` is only the host-mapped port. Correct the Keycloak database URL to use the container port before relying on Keycloak startup. This README-only update does not change application or Compose configuration.

## Environment configuration

The frontend and backend currently use local service addresses in their source configuration: Keycloak at `http://localhost:8080`, the API at `http://localhost:5000`, and PostgreSQL at `localhost:5433`. The backend reads the root `.env` file. Keep credentials and client secrets in that ignored file, not in source code or documentation.

## Database setup

Compose runs `database/init/01-create-databases.sql` when PostgreSQL initializes a new data directory; it creates the application and Keycloak databases and users. It does not apply the application schema. Apply the files under `database/schema/` manually in numeric order, checking whether each migration is already present first. Existing database volumes are persistent and initialization scripts are not rerun for them. See [database/README.md](database/README.md) for migration checks and safe application instructions.

## Authentication and authorization

The frontend uses Keycloak JS and the backend validates bearer access tokens against the configured Keycloak issuer and signing keys. Protected API routes also enforce realm roles. Configure the `dentacare` realm, the `dentacare-frontend` client, and the `ADMIN`, `RECEPTIONIST`, and `DENTIST` realm roles; assign the appropriate role to each user. The repository does not include an automated realm import, so the Keycloak realm and client must be configured in the Keycloak instance.

Frontend route guards control which workspace pages are shown, but authorization is also enforced by the backend. Dentist ownership is resolved from the authenticated token rather than a dentist ID selected by the browser.

## Development checks

Run the frontend checks from `frontend/`:

```powershell
npm run lint
npm run build
```

The backend package currently provides `start` and `dev` scripts. To check JavaScript syntax without changing the database:

```powershell
Get-ChildItem .\backend\src -Recurse -Filter '*.js' | ForEach-Object { node --check $_.FullName }
```

## Future improvements

- Add automated integration tests for role boundaries and appointment workflows.
- Make local service URLs and ports configurable rather than fixed in source.
- Provide a versioned Keycloak realm configuration and a repeatable migration process.
- Define currency and payment lifecycle rules before adding payment collection or refunds.