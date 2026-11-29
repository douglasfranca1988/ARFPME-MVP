#!/bin/bash
# ARFPME - Database Initialization Script
# This runs inside the PostgreSQL container on first startup

set -e

# Create extensions
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS "pgcrypto";
    CREATE EXTENSION IF NOT EXISTS "citext";
    
    -- Create index for better performance on common queries
    -- These will be created by Prisma migrations, but we can add custom ones here if needed
EOSQL

echo "✅ Database initialized with extensions"