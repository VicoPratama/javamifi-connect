-- Row Level Security. Default deny; every grant below is deliberate.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Public catalogue and content: read what is published.
grant select on public.categories, public.destinations, public.products, public.product_destinations,
  public.product_variants, public.banners, public.faqs, public.site_content to anon, authenticated;

create policy "read active categories"   on public.categories   for select using (is_active);
create policy "read active destinations" on public.destinations for select using (status = 'active');
create policy "read active products"     on public.products     for select using (status = 'active');
create policy "read links of active products" on public.product_destinations for select
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
create policy "read variants of active products" on public.product_variants for select
  using (is_active and exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
create policy "read active banners" on public.banners for select using (is_active);
create policy "read active faqs"    on public.faqs    for select using (is_active);
create policy "read site content"   on public.site_content for select using (true);

-- Admin catalogue management.
do $$
declare t text;
begin
  foreach t in array array['categories','destinations','products','product_destinations','product_variants',
    'coupons','banners','faqs','site_content'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "admin manages %1$s" on public.%1$I for all to authenticated
      using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Profiles: own row; role is not writable by any client role.
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
create policy "read own profile"   on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Orders: customers read their own, admins read all. Admins may change fulfilment ONLY:
-- payment_status has no column grant, so it cannot be edited by hand.
grant select on public.orders, public.order_items, public.order_events to authenticated;
grant update (fulfillment_status) on public.orders to authenticated;
create policy "read own or all as admin" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "admin updates fulfilment" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "read own order items" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
create policy "read own order events" on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

-- Payments and logs: admin read-only, written by the server.
grant select on public.payments, public.payment_events, public.automation_events to authenticated;
create policy "admin reads payments"          on public.payments          for select to authenticated using (public.is_admin());
create policy "admin reads payment events"    on public.payment_events    for select to authenticated using (public.is_admin());
create policy "admin reads automation events" on public.automation_events for select to authenticated using (public.is_admin());

-- Media bucket (hosted Supabase only; the embedded database has no storage schema).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('media', 'media', true, 4194304, array['image/png','image/jpeg','image/webp','image/avif'])
    on conflict (id) do nothing;
  end if;
end $$;
