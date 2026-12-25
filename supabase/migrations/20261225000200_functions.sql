-- Transactional business operations. Callable by the server only (see revokes below).

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Creates order, items, pending payment and timeline atomically. Prices arrive already
-- computed by the pricing service from product_variants, never from the browser.
create or replace function public.create_order(p jsonb) returns jsonb
language plpgsql set search_path = public as $$
declare
  v_order   public.orders;
  v_payment public.payments;
  v_item    jsonb;
  v_left    int;
begin
  select * into v_order from public.orders where idempotency_key = p ->> 'idempotency_key';
  if found then
    return jsonb_build_object('order_id', v_order.id, 'reference', v_order.reference,
      'access_token', v_order.access_token, 'replayed', true);
  end if;

  if p ->> 'coupon_code' is not null then
    update public.coupons set redeemed_count = redeemed_count + 1
     where code = p ->> 'coupon_code' and is_active
       and (max_redemptions is null or redeemed_count < max_redemptions);
    if not found then raise exception 'COUPON_UNAVAILABLE'; end if;
  end if;

  insert into public.orders (reference, idempotency_key, user_id, customer_name, customer_email, customer_phone,
    destination, travel_date, subtotal, discount, total, coupon_code, payment_method)
  values (p ->> 'reference', p ->> 'idempotency_key', (p ->> 'user_id')::uuid, p ->> 'customer_name',
    p ->> 'customer_email', p ->> 'customer_phone', p ->> 'destination', (p ->> 'travel_date')::date,
    (p ->> 'subtotal')::numeric, (p ->> 'discount')::numeric, (p ->> 'total')::numeric,
    p ->> 'coupon_code', p ->> 'payment_method')
  returning * into v_order;

  for v_item in select * from jsonb_array_elements(p -> 'items') loop
    update public.products
       set stock = stock - (v_item ->> 'quantity')::int
     where id = (v_item ->> 'product_id')::uuid and stock is not null
       and stock >= (v_item ->> 'quantity')::int;
    if not found then
      select stock into v_left from public.products where id = (v_item ->> 'product_id')::uuid;
      if v_left is not null then raise exception 'OUT_OF_STOCK:%', v_item ->> 'product_name'; end if;
    end if;

    insert into public.order_items (order_id, product_id, variant_id, product_name, category_slug, destination,
      image_url, data_gb, validity_days, unit_price, quantity, line_total, activation_steps)
    values (v_order.id, (v_item ->> 'product_id')::uuid, (v_item ->> 'variant_id')::uuid, v_item ->> 'product_name',
      v_item ->> 'category_slug', v_item ->> 'destination', v_item ->> 'image_url', (v_item ->> 'data_gb')::numeric,
      (v_item ->> 'validity_days')::int, (v_item ->> 'unit_price')::numeric, (v_item ->> 'quantity')::int,
      (v_item ->> 'unit_price')::numeric * (v_item ->> 'quantity')::int, coalesce(v_item -> 'activation_steps', '[]'));
  end loop;

  insert into public.payments (order_id, provider, transaction_ref, amount, charge_amount, fx_rate, fx_source)
  values (v_order.id, p ->> 'provider', p ->> 'transaction_ref', v_order.total,
    (p ->> 'charge_amount')::numeric, (p ->> 'fx_rate')::numeric, p ->> 'fx_source')
  returning * into v_payment;

  insert into public.order_events (order_id, type, message)
  values (v_order.id, 'order.created', 'Order received. Awaiting payment.');

  return jsonb_build_object('order_id', v_order.id, 'reference', v_order.reference,
    'access_token', v_order.access_token, 'replayed', false);
end $$;

-- Applies a verified provider status exactly once. Row lock + transition guard make
-- duplicate and out-of-order notifications harmless.
create or replace function public.apply_payment_status(
  p_transaction_ref text, p_status text, p_payment_type text, p_provider_txn text
) returns jsonb
language plpgsql set search_path = public as $$
declare
  v_pay     public.payments;
  v_order   public.orders;
  v_allowed boolean;
  v_released boolean;
begin
  select * into v_pay from public.payments where transaction_ref = p_transaction_ref for update;
  if not found then raise exception 'PAYMENT_NOT_FOUND'; end if;

  if v_pay.status = p_status then
    return jsonb_build_object('changed', false, 'outcome', 'duplicate', 'order_id', v_pay.order_id, 'status', v_pay.status);
  end if;

  v_allowed := case
    when v_pay.status in ('pending', 'challenge') then true
    -- a denied attempt can be retried on the same Snap transaction; late settlements must not be lost
    when v_pay.status in ('failed', 'expired', 'cancelled') then p_status = 'paid'
    when v_pay.status = 'paid' then p_status = 'refunded'
    else false
  end;
  if not v_allowed then
    return jsonb_build_object('changed', false, 'outcome', 'ignored', 'order_id', v_pay.order_id, 'status', v_pay.status);
  end if;

  v_released := v_pay.status in ('expired', 'cancelled');

  update public.payments set status = p_status,
    payment_type = coalesce(p_payment_type, payment_type),
    provider_transaction_id = coalesce(p_provider_txn, provider_transaction_id),
    paid_at = case when p_status = 'paid' then now() else paid_at end
  where id = v_pay.id;

  update public.orders set payment_status = p_status,
    paid_at = case when p_status = 'paid' then now() else paid_at end,
    fulfillment_status = case
      when p_status = 'paid' then 'processing'
      when p_status in ('expired', 'cancelled') then 'cancelled'
      else fulfillment_status end
  where id = v_pay.order_id returning * into v_order;

  if p_status in ('expired', 'cancelled') then
    update public.products pr set stock = pr.stock + i.quantity
      from (select product_id, sum(quantity)::int quantity from public.order_items where order_id = v_order.id group by 1) i
     where pr.id = i.product_id and pr.stock is not null;
    update public.coupons set redeemed_count = greatest(0, redeemed_count - 1) where code = v_order.coupon_code;
  elsif p_status = 'paid' and v_released then
    update public.products pr set stock = greatest(0, pr.stock - i.quantity)
      from (select product_id, sum(quantity)::int quantity from public.order_items where order_id = v_order.id group by 1) i
     where pr.id = i.product_id and pr.stock is not null;
  end if;

  insert into public.order_events (order_id, type, message) values (v_order.id, 'payment.' || p_status,
    case p_status
      when 'paid' then case when v_pay.provider = 'mock' then 'Simulated payment confirmed (demo mode).' else 'Payment verified by Midtrans.' end
      when 'challenge' then 'Payment is under review.'
      when 'failed' then 'Payment attempt was declined.'
      when 'expired' then 'Payment window expired.'
      when 'cancelled' then 'Payment was cancelled.'
      when 'refunded' then 'Payment was refunded.'
      else 'Payment is pending.' end);

  return jsonb_build_object('changed', true, 'outcome', 'applied', 'order_id', v_order.id, 'status', p_status);
end $$;

-- Fixed-window limiter shared by all server instances.
create or replace function public.hit_rate_limit(p_key text, p_limit int, p_window_seconds int) returns boolean
language plpgsql set search_path = public as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits   int;
begin
  insert into public.rate_limits (key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = rate_limits.hits + 1
  returning hits into v_hits;
  if v_hits = 1 then delete from public.rate_limits where window_start < now() - interval '1 day'; end if;
  return v_hits <= p_limit;
end $$;

-- Fulfilment changes by staff leave a customer-visible trace.
create or replace function public.log_fulfillment_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.fulfillment_status is distinct from old.fulfillment_status and new.payment_status = old.payment_status then
    insert into public.order_events (order_id, type, message) values (new.id, 'fulfillment.' || new.fulfillment_status,
      case new.fulfillment_status
        when 'processing' then 'Your order is being prepared.'
        when 'ready' then 'Your order is ready for activation or pickup.'
        when 'shipped' then 'Your order has been shipped.'
        when 'completed' then 'Order completed.'
        when 'cancelled' then 'Order was cancelled.'
        else 'Order returned to the queue.' end);
  end if;
  return new;
end $$;
create trigger orders_fulfillment_log after update on public.orders
  for each row execute function public.log_fulfillment_change();

revoke execute on function public.create_order(jsonb) from public, anon, authenticated;
revoke execute on function public.apply_payment_status(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.hit_rate_limit(text, int, int) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.log_fulfillment_change() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
