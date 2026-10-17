
-- Step 1: Create the application role.
--   The password is NOT stored in the repository: it is passed in by script.bat as a psql variable
--   from the environment variable NOTENODE_DB_PASSWORD  (-v notenode_password="...").
--   psql fails loudly if the variable is undefined, so no default credential can leak.
CREATE USER notenode WITH PASSWORD :'notenode_password';

-- Step 2: Grant CONNECT permission to the database
GRANT CONNECT ON DATABASE notenode TO notenode;

-- Step 3: Grant USAGE permission on the schema
GRANT USAGE ON SCHEMA public TO notenode;

-- Step 4: Grant read and write permissions on all existing tables in the schema
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO notenode;

-- Step 5: Grant permissions for sequences
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO notenode;

-- Step 6: Set default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO notenode; -- For runtime only
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO notenode;
