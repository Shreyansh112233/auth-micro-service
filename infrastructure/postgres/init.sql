-- Create database if not exists (run as superuser)
SELECT 'CREATE DATABASE auth_microservice'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_microservice')\gexec

\c auth_microservice;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
