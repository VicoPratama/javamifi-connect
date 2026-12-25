-- The catalogue is priced in whole rupiah. Earlier rows were in US dollars.
-- Catalogue prices convert at Rp 16.000 and round to the nearest thousand. Orders keep what the customer was charged.
alter table public.products drop constraint if exists products_currency_check;
update public.products set currency = 'IDR';
alter table public.products alter column currency set default 'IDR', add constraint products_currency_check check (currency = 'IDR');

update public.product_variants set price = round(price * 16000, -3);

update public.coupons set min_subtotal = 1000000, description = replace(description, '$80', 'Rp 1.000.000') where code = 'GROUP20' and min_subtotal = 80;
update public.coupons set min_subtotal = round(min_subtotal * 16000, -3) where min_subtotal > 0 and min_subtotal < 10000;
update public.banners set body = replace(body, '$80', 'Rp 1.000.000');

with charged as (
  select distinct on (order_id) order_id, fx_rate from public.payments order by order_id, created_at
)
update public.order_items i
   set unit_price = round(i.unit_price * c.fx_rate), line_total = round(i.unit_price * c.fx_rate) * i.quantity
  from charged c where c.order_id = i.order_id;

with charged as (
  select distinct on (order_id) order_id, charge_amount, fx_rate from public.payments order by order_id, created_at
)
update public.orders o
   set currency = 'IDR', total = c.charge_amount, discount = round(o.discount * c.fx_rate),
       subtotal = c.charge_amount + round(o.discount * c.fx_rate)
  from charged c where c.order_id = o.id;

update public.payments set amount = charge_amount, currency = 'IDR';
alter table public.orders alter column currency set default 'IDR';
alter table public.payments alter column currency set default 'IDR';
comment on column public.payments.fx_rate is '1 for orders placed in rupiah. Older orders keep the dollar rate used at the time.';
