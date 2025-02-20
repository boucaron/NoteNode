psql -U postgres -h localhost -p 5432 -c "create database notenode;"
psql -U postgres -h localhost -p 5432 -d notenode -f createSchema.SQL
psql -U postgres -h localhost -p 5432 -d notenode -f user.SQL


# Finally connect with the correct user on the database
psql -U notenode -h localhost -p 5432 -d notenode
