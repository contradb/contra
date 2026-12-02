#!/usr/bin/env bash
set -euo pipefail

# development database.yml reads the host from this variable and has no
# username, so the Postgres role has to match this container's user ("contra").
: "${CONTRADB_DATABASE_HOST:=db}"
export CONTRADB_DATABASE_HOST

echo "Waiting for Postgres at ${CONTRADB_DATABASE_HOST}:5432..."
until (echo > "/dev/tcp/${CONTRADB_DATABASE_HOST}/5432") >/dev/null 2>&1; do
  sleep 1
done

# The server may accept TCP connections while still finishing initdb, so retry
# until Rails can actually create/connect to the database.
for attempt in $(seq 1 60); do
  if bin/rails db:create; then
    break
  fi
  if [ "${attempt}" -eq 60 ]; then
    echo "Could not create/connect to the database after 60 attempts." >&2
    exit 1
  fi
  sleep 2
done

if bin/rails runner 'exit(ActiveRecord::Base.connection.data_source_exists?("dances") ? 0 : 1)'; then
  bin/rails db:migrate
else
  # Fresh volume: use the checked-in schema, as README.md says.
  bin/rails db:schema:load
fi

# Idempotent: creates the 'unknown' choreographer and the 'verified' tag.
bin/rails db:seed

exec "$@"
