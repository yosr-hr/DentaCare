\getenv dentacare_db_password DENTACARE_DB_PASSWORD
\getenv keycloak_db_password KEYCLOAK_DB_PASSWORD

CREATE USER dentacare_app WITH PASSWORD :'dentacare_db_password'; 
CREATE DATABASE dentacare OWNER dentacare_app;

CREATE USER keycloak WITH PASSWORD :'keycloak_db_password';
CREATE DATABASE keycloak OWNER keycloak;
