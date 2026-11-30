# Database setup and manual migrations

The PostgreSQL service is defined in the repository-root `docker-compose.yml`. Its host port is `5433`, while the container listens on `5432`; the persistent volume is named `postgres_data`.

Compose mounts only `database/init/01-create-databases.sql` into PostgreSQL's initialization directory. That script creates the `dentacare` and `keycloak` databases and their application users, and runs only when PostgreSQL initializes a new data directory. Files under `database/schema/` are not applied automatically; they must be applied manually to an existing `dentacare` database.

Apply schema files in this order, only when their objects are not already present:

1. `01-create-tables.sql`: core application tables.
2. `02-create-clinical-records.sql`: clinical-record lifecycle tables and protections.
3. `03-create-patient-treatments.sql`: the simplified performed patient-treatment table.

Do not rerun a schema file just because the application was restarted. Inspect the target database first. Back up important data before schema changes. If a check shows a partial or unexpected schema, stop and investigate instead of rerunning a migration.

## Prepare the database connection

Run commands from the repository root in PowerShell. Ensure PostgreSQL is running and resolve the configured container superuser:

```powershell
docker ps --filter "name=dentacare-postgres"
$pgUser = (docker exec dentacare-postgres printenv POSTGRES_USER).Trim()
```

## Apply the core schema

Check whether the core tables already exist:

```powershell
docker exec dentacare-postgres psql -U $pgUser -d dentacare -tAc "SELECT to_regclass('public.dentists'), to_regclass('public.patients'), to_regclass('public.appointments'), to_regclass('public.treatments');"
```

If all expected tables exist, skip this migration. If none exist and this is a new application database, apply the schema:

```powershell
Get-Content -Raw .\database\schema\01-create-tables.sql | docker exec -i dentacare-postgres psql -v ON_ERROR_STOP=1 -U $pgUser -d dentacare
```

This base schema is not written to be rerun. It does not wrap all statements in a transaction; if it fails, stop and inspect the database before taking any further action.

## Apply the clinical-records migration

Check whether both clinical-record tables exist:

```powershell
docker exec dentacare-postgres psql -U $pgUser -d dentacare -tAc "SELECT to_regclass('public.clinical_records'), to_regclass('public.clinical_record_treatments');"
```

If both names are returned, skip the migration. If neither exists and the core schema is present, apply it:

```powershell
Get-Content -Raw .\database\schema\02-create-clinical-records.sql | docker exec -i dentacare-postgres psql -v ON_ERROR_STOP=1 -U $pgUser -d dentacare
```

The migration has a transaction. `ON_ERROR_STOP=1` stops `psql` on the first error, allowing the transaction to roll back.

Verify the tables:

```powershell
docker exec dentacare-postgres psql -U $pgUser -d dentacare -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('clinical_records', 'clinical_record_treatments') ORDER BY table_name;"
```

The migration also creates indexes, constraints, and triggers. If it fails, preserve the error output, inspect the schema, and resolve the cause before attempting any retry.

## Apply the patient-treatments migration

Performed patient treatments are stored separately from appointment treatment selections and clinical-record treatments. Check whether the table exists:

```powershell
docker exec dentacare-postgres psql -U $pgUser -d dentacare -tAc "SELECT to_regclass('public.patient_treatments');"
```

If the table exists, skip the migration. If it does not exist and the core schema is present, apply it:

```powershell
Get-Content -Raw .\database\schema\03-create-patient-treatments.sql | docker exec -i dentacare-postgres psql -v ON_ERROR_STOP=1 -U $pgUser -d dentacare
```

This additive migration has a transaction and creates a new table and index. It does not alter or delete existing patient, appointment, clinical-record, or treatment data.

## Protect existing data

- Do not use `docker compose down -v`, `docker volume rm`, database drop commands, or database reset commands as part of setup or migration.
- Existing volumes are persistent; initialization scripts are not rerun for them.
- Do not rerun a migration after it has created its objects. If the schema is partial or unexpected, stop and get the state reviewed.
