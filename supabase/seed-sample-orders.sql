-- OPTIONAL sample orders for exploring the dashboard. Every row is flagged is_demo = true,
-- shown with a "Sample" label in the CMS and removable with one click or:
--   delete from public.orders where is_demo;
with picks as (
  select g.n,
         now() - make_interval(days => (g.n * 2) % 28, hours => (g.n * 5) % 24) as at,
         (array['paid','paid','paid','pending','paid','expired','paid','failed'])[1 + g.n % 8] as pay,
         v.*, row_number() over (partition by g.n order by md5(g.n::text || v.variant_id::text)) as rn
  from generate_series(1, 18) as g(n)
  cross join (
    select pv.id variant_id, pv.data_gb, pv.validity_days, pv.price, p.id product_id, p.name, p.image_url,
           p.activation_steps, c.slug category_slug, d.name destination
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    join public.categories c on c.id = p.category_id
    join public.product_destinations pd on pd.product_id = p.id and pd.is_primary
    join public.destinations d on d.id = pd.destination_id
    where pv.is_default
  ) v
), chosen as (select * from picks where rn = 1),
new_orders as (
  insert into public.orders (reference, customer_name, customer_email, customer_phone, destination, subtotal, total,
    payment_status, fulfillment_status, is_demo, paid_at, created_at)
  select 'JM-DEMO-' || lpad(n::text, 4, '0'), 'Sample Customer ' || n, 'sample' || n || '@example.com', '+620000000000',
    destination, price, price, pay,
    case when pay = 'paid' then (array['processing','ready','completed'])[1 + n % 3] when pay = 'expired' then 'cancelled' else 'unfulfilled' end,
    true, case when pay = 'paid' then at + interval '2 minutes' end, at
  from chosen returning id, reference, total, payment_status, created_at, paid_at
), new_items as (
  insert into public.order_items (order_id, product_id, variant_id, product_name, category_slug, destination, image_url,
    data_gb, validity_days, unit_price, quantity, line_total, activation_steps)
  select o.id, c.product_id, c.variant_id, c.name, c.category_slug, c.destination, c.image_url, c.data_gb,
    c.validity_days, c.price, 1, c.price, c.activation_steps
  from chosen c join new_orders o on o.reference = 'JM-DEMO-' || lpad(c.n::text, 4, '0')
), new_events as (
  insert into public.order_events (order_id, type, message, created_at)
  select id, 'order.created', 'Sample order created by the seed script.', created_at from new_orders
)
insert into public.payments (order_id, provider, transaction_ref, amount, charge_amount, fx_rate, fx_source, status, payment_type, paid_at, created_at)
select id, 'mock', reference || '-P1', total, round(total * 16000), 16000, 'sample', payment_status, 'simulated', paid_at, created_at
from new_orders;
