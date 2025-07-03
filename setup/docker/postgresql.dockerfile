# Use the official PostgreSQL image from Docker Hub
FROM postgres:16

# Environment variables to set the default database, user, and password
ENV POSTGRES_DB=notenode
ENV POSTGRES_USER=notenodeadm
ENV POSTGRES_PASSWORD=changeme

# Copy any initialization SQL scripts into the container
# You can place SQL files inside a 'sql' folder in the build context (same folder as this Dockerfile)
COPY ./sql/*.sql /docker-entrypoint-initdb.d/

# Expose the default PostgreSQL port
EXPOSE 5432