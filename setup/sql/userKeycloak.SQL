-- Step 0:
-- create database keycloak with encoding 'UTF8';

-- Step 1: Create the Keycloak role.
--   Password comes from scriptKeycloak.bat via -v keycloak_db_password="%KEYCLOAK_DB_PASSWORD%"
--   Nothing is stored in the repository.
CREATE USER keycloak WITH PASSWORD :'keycloak_db_password';

GRANT CONNECT ON DATABASE keycloak TO keycloak;
GRANT CREATE ON SCHEMA public TO keycloak;
GRANT ALL PRIVILEGES ON DATABASE keycloak TO keycloak;

-- Set default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO keycloak;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO keycloak;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON FUNCTIONS TO keycloak;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TYPES TO keycloak;
