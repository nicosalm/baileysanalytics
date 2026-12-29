#!/usr/bin/env bash
# Restores a copy made by create.sh into a new Supabase project. Nothing is written unless the
# whole restore succeeds, apart from the logins, which go in first.
set -euo pipefail
source "$(dirname "$0")/common.sh"

: "${DATABASE_URL:?is not set}" "${AGE_KEY_FILE:?is not set}"
copy="${1:?usage: restore.sh <copy.tar.age>}"

age --decrypt --identity "$AGE_KEY_FILE" < "$copy" |
  docker run --rm --interactive --env DATABASE_URL "$POSTGRES_IMAGE" sh -euc '
    cd /tmp && tar -xf -
    sql() { psql "$DATABASE_URL" --no-psqlrc --quiet --tuples-only --no-align --set=ON_ERROR_STOP=1 "$@"; }

    if [ "$(sql --command "select count(*) from pg_tables where schemaname = '\''public'\''")" != 0 ]; then
      echo "This database already has tables. Restore into a new project." >&2
      exit 1
    fi

    # before the sign-up trigger exists, or every login would get a second, empty account
    pg_restore --dbname="$DATABASE_URL" --data-only --single-transaction logins.dump

    # a new project lets browsers use everything created in it, which the copy would not undo
    for kind in tables sequences functions; do
      sql --command "alter default privileges in schema public revoke all on $kind from anon, authenticated, service_role"
    done

    # these already exist in a new project and belong to Supabase
    pg_restore --list app.dump | grep -v -E " SCHEMA - public | DEFAULT ACL .* supabase_admin$" > app.list
    pg_restore --dbname="$DATABASE_URL" --no-owner --single-transaction --use-list=app.list app.dump
    sql --single-transaction --file=extras.sql
  '
echo "Restored. Finish with the steps in supabase/backup/README.md."
