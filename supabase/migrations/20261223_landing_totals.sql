-- totals across real customers for the landing page. returns one row of sums and nothing that
-- identifies a customer; the worker rounds them before they leave the API.
create or replace function public.landing_totals()
returns table (revenue numeric, reservations bigint, nights bigint, properties bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce(sum(b.total_amount), 0),
    count(*),
    coalesce(sum(b.departure - b.arrival), 0),
    count(distinct b.property_id)
  from public.bookings b
  join public.tenants t on t.id = b.tenant_id
  where b.status = 'active'
    and t.email is distinct from 'demo@baileysanalytics.com'
$$;

-- only the worker's service role calls this
revoke execute on function public.landing_totals() from public, anon, authenticated;
grant execute on function public.landing_totals() to service_role;
