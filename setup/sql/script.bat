@echo off
REM Bootstrap the NoteNode PostgreSQL database.
REM
REM Required environment variable (never hardcode passwords in this file):
REM     set NOTENODE_DB_PASSWORD=your-strong-password
REM
REM Usage:
REM     set NOTENODE_DB_PASSWORD=...
REM     script.bat

if "%NOTENODE_DB_PASSWORD%"=="" (
    echo ERROR: NOTENODE_DB_PASSWORD is not set.
    echo        set NOTENODE_DB_PASSWORD=your-strong-password   and run this script again.
    exit /b 1
)

psql -U postgres -h localhost -p 5432 -c "create database notenode;"
psql -U postgres -h localhost -p 5432 -d notenode -f createSchema.SQL
psql -U postgres -h localhost -p 5432 -d notenode -v notenode_password="%NOTENODE_DB_PASSWORD%" -f user.SQL

REM notenode_attachments is part of the app schema: without it the backend fails Hibernate validation
REM (Schema validation: missing table [notenode_attachments]), so apply it here too.
psql -U postgres -h localhost -p 5432 -d notenode -f attachmentsSchema.SQL

REM Finally connect with the correct user on the database
psql -U notenode -h localhost -p 5432 -d notenode
