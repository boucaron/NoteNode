@echo off
REM Bootstrap the Keycloak PostgreSQL database.
REM
REM Required environment variable (never hardcode passwords in this file):
REM     set KEYCLOAK_DB_PASSWORD=your-strong-password
REM
REM Usage:
REM     set KEYCLOAK_DB_PASSWORD=...
REM     scriptKeycloak.bat

if "%KEYCLOAK_DB_PASSWORD%"=="" (
    echo ERROR: KEYCLOAK_DB_PASSWORD is not set.
    echo        set KEYCLOAK_DB_PASSWORD=your-strong-password   and run this script again.
    exit /b 1
)

psql -U postgres -h localhost -p 5432 -c "create database keycloak;"
psql -U postgres -h localhost -p 5432 -d keycloak -v keycloak_db_password="%KEYCLOAK_DB_PASSWORD%" -f userKeycloak.SQL
