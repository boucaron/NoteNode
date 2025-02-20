CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), -- UUID as PK
    application_user_id VARCHAR(255) UNIQUE NOT NULL, -- Internal app identifier (e.g., username or unique app user ID)
    keycloak_user_id VARCHAR(255) UNIQUE, -- Stores the Keycloak user ID after creation
    username VARCHAR(255) NOT NULL, -- Login username
    email VARCHAR(255), -- User's email, could be used for login
    roles JSONB, -- List of roles in the app or mapped to Keycloak roles
    keycloak_groups JSONB, -- List of Keycloak groups user belongs to (optional)
    department VARCHAR(255), -- Optional: store organizational info for use in your app
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, -- Timestamp of user creation
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP -- Timestamp of last update
);

