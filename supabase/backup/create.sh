#!/usr/bin/env bash
# Writes one encrypted copy of what a new Supabase project needs to replace this one.
# Prints no names, sizes or counts, because the nightly job's log is public.
set -euo pipefail
source "$(dirname "$0")/common.sh"

: "${DATABASE_URL:?is not set}" "${AGE_RECIPIENT:?is not set}"
output="${1:?usage: create.sh <output file>}"

MUST_HAVE_ROWS=(app.dump:tenants app.dump:bookings app.dump:subscriptions logins.dump:users)

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# the shell inside the container expands DATABASE_URL, which keeps it out of the process list
postgres() {
  docker run --rm --interactive --env DATABASE_URL "$POSTGRES_IMAGE" sh -c "$1"
}

# the app before the logins: someone who signs up in between is then an extra login, not a
# tenant whose login is missing. webhook_events is a log that nothing needs after a restore
postgres 'pg_dump "$DATABASE_URL" --format=custom --schema=public --exclude-table-data=public.webhook_events' > "$work/app.dump"
postgres 'pg_dump "$DATABASE_URL" --format=custom --data-only --table=auth.users --table=auth.identities' > "$work/logins.dump"

# the parts of the app that live outside the public schema
postgres 'psql "$DATABASE_URL" --no-psqlrc --quiet --tuples-only --no-align --set=ON_ERROR_STOP=1' > "$work/extras.sql" <<'SQL'
select pg_get_triggerdef(oid) || ';' from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal;
select format('alter publication %I add table %I.%I;', pubname, schemaname, tablename)
  from pg_publication_tables where schemaname = 'public';
select format('alter role %I set %s = %L;', rolname, split_part(setting, '=', 1), split_part(setting, '=', 2))
  from pg_db_role_setting join pg_roles on pg_roles.oid = setrole, unnest(setconfig) as setting
  where rolname = 'service_role';
SQL

# an empty export must fail here, before it replaces last week's good copy
for entry in "${MUST_HAVE_ROWS[@]}"; do
  postgres "pg_restore --data-only --table=${entry#*:} --file=-" < "$work/${entry%%:*}" |
    awk '/^COPY /{copying=1; next} /^\\\.$/{copying=0} copying{rows++} END{exit !rows}' ||
    { echo "::error::The export has no rows for ${entry#*:}, so nothing was uploaded."; exit 1; }
done
grep -q 'create_tenant_for_new_user' "$work/extras.sql" || { echo "::error::The sign-up trigger is missing from the export."; exit 1; }

tar -C "$work" -cf - app.dump logins.dump extras.sql | age --recipient "$AGE_RECIPIENT" > "$output"
