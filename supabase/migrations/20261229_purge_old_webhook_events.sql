-- webhook_events kept every OwnerRez payload for good and grew to two thirds of the database,
-- although nothing reads a payload once its event is processed. The hourly cron calls this
-- function to delete old events.

-- Deletes up to p_batch events created before p_before and returns how many were deleted.
-- Each tenant's newest event is kept whatever its age: the settings page shows it as the
-- last update.
create or replace function purge_old_webhook_events(p_before timestamptz, p_batch integer default 2000)
returns integer
language plpgsql
set search_path = public
set lock_timeout = '3s'
as $$
declare
  deleted integer;
begin
  delete from webhook_events
  where id in (
    select w.id
    from webhook_events w
    where w.created_at < p_before
      and w.created_at < (select max(newest.created_at) from webhook_events newest where newest.tenant_id = w.tenant_id)
    order by w.created_at
    limit p_batch
  );
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

revoke execute on function purge_old_webhook_events(timestamptz, integer) from public, anon, authenticated;
grant execute on function purge_old_webhook_events(timestamptz, integer) to service_role;
