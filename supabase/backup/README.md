# Database backups

Every night `.github/workflows/backup.yml` saves an encrypted copy of the production database to the private R2 bucket `baileysanalytics-backups`. Copies are named by weekday, so there are never more than seven.

A copy holds the app's tables, functions and permissions, plus everyone's logins. It leaves out the rows of `webhook_events`, which nothing needs after a restore.

Only the age key can open a copy. If the key is lost, so are the backups.

## Set up

This is done for production. To start again:

1. Make a key with `age-keygen -o backup-key.txt` (`brew install age`), save the file in 1Password, then delete it. Copies made with an old key still need that key.
2. Create the bucket: `wrangler r2 bucket create baileysanalytics-backups`.
3. In Cloudflare, under R2 > Manage API tokens, create a token with Object Read & Write on that bucket only. Wrangler can't do this step.
4. Add the settings to GitHub. Each command asks for its value.

   ```sh
   gh variable set BACKUP_AGE_RECIPIENT   # the public key, age1...
   gh secret set BACKUP_DATABASE_URL      # the session pooler URL, port 5432
   gh secret set R2_ACCOUNT_ID
   gh secret set R2_ACCESS_KEY_ID
   gh secret set R2_SECRET_ACCESS_KEY
   ```

5. Run `gh workflow run backup.yml` and check that the file appears in the bucket.

GitHub emails you when a run fails. It also turns off scheduled jobs after 60 days without a commit, and the last seven copies stay in the bucket when that happens.

## Restore

1. Create a new Supabase project on Postgres 17 and download a copy:

   ```sh
   wrangler r2 object get baileysanalytics-backups/monday.tar.age --remote --file monday.tar.age
   ```

2. Restore it. Docker must be running. The script stops if the database already has tables.

   ```sh
   DATABASE_URL='<session pooler URL of the new project>' AGE_KEY_FILE=backup-key.txt supabase/backup/restore.sh monday.tar.age
   ```

3. Set up what a copy can't hold: the auth settings (site URL, redirect URLs, SMTP, anonymous sign-ins) and the email templates in `supabase/templates`.
4. Point the app at the new project: `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` on the worker, and the `VITE_SUPABASE_*` variables in GitHub.
5. Run "Sync all data" for each account to bring in bookings made since the copy.
