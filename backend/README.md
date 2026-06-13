# Backend for NoteNode

Nothing special just regular SpringBoot



# Devel

mvn clean install -DskipTests
mvn spring-boot:run

# Run-Time Deps

postgresl database
minio server: minio.exe server MYDATADIR
keycloak server + its database:

* set KEYCLOAK\_ADMIN=admin
* set KEYCLOAK\_ADMIN\_PASSWORD=changeme
* kc.bat start-dev --http-port=8081

\# FrontEnd

npm run dev -- --host



