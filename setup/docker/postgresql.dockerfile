# Use the official PostgreSQL image from Docker Hub
FROM postgres:16

# Build with the setup/ folder as the build context (run from the repository root):
#   docker build -f setup\docker\postgresql.dockerfile -t notenode-postgres setup
#   docker run -d --name notenode-postgres -p 5432:5432 -e POSTGRES_PASSWORD=<strong> notenode-postgres
#
# No password is baked into the image: POSTGRES_PASSWORD must be given at run time
# (the official postgres image refuses to start without it).
#
# POSTGRES_USER must stay 'postgres': setup/sql/createSchema.SQL is a pg_dump and contains
# 'OWNER TO postgres' / 'ALTER DEFAULT PRIVILEGES FOR ROLE postgres' statements.
ARG POSTGRES_DB=notenode
ARG POSTGRES_USER=postgres
ARG POSTGRES_INITDB_ARGS=--encoding=UTF8

ENV POSTGRES_DB=$POSTGRES_DB
ENV POSTGRES_USER=$POSTGRES_USER
ENV POSTGRES_INITDB_ARGS=$POSTGRES_INITDB_ARGS

EXPOSE 5432
