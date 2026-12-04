-- The Rooster: pedidos de ponta a ponta (Sprint 2)

alter table public.orders
  add column tracking_token uuid not null default gen_random_uuid() unique,
  add column request_id uuid unique;

-- Senha diária: a linha do dia fica travada até o fim da transação
create table public.order_counters (
  day date primary key,
  last_number integer not null
);
alter table public.order_counters enable row level security;
revoke all on public.order_counters from anon, authenticated;

-- Mesma regra de getFreeSauceCount (src/utils/pricing.js)
create function public.free_sauce_count(description text) returns integer
language sql immutable set search_path = '' as $$
  select case when m is null then 0 else coalesce(m[1]::integer, 1) end
  from (select regexp_match(lower(coalesce(description, '')), '(?:(\d+)|um|uma)\s*molho') as m) s;
$$;

create function public.find_coupon(code_input text) returns public.coupons
language sql stable security definer set search_path = '' as $$
  select * from public.coupons
  where code = upper(trim(code_input))
    and active
    and (valid_until is null or valid_until > now())
    and (max_uses is null or uses < max_uses);
$$;
revoke execute on function public.find_coupon(text) from public, anon, authenticated;

-- Devolve só a taxa de um código informado; a lista de cupons continua privada
create function public.validate_coupon(code_input text) returns numeric
language sql stable security definer set search_path = '' as $$
  select (public.find_coupon(code_input)).rate;
$$;

-- Único caminho para criar pedido. Preços, cupom, taxa e mínimo vêm do banco.
create function public.create_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  profile public.profiles;
  settings public.store_settings;
  existing public.orders;
  coupon public.coupons;
  product public.products;
  extra public.extras;
  item jsonb;
  chosen jsonb;
  priced jsonb := '[]'::jsonb;
  item_extras jsonb;
  item_quantity integer;
  extra_quantity integer;
  free_left integer;
  free_used integer;
  unit numeric(10, 2);
  v_subtotal numeric(10, 2) := 0;
  v_discount numeric(10, 2) := 0;
  v_fee numeric(10, 2) := 0;
  v_total numeric(10, 2);
  v_change numeric(10, 2);
  v_type text := payload ->> 'type';
  v_payment text := payload ->> 'payment_method';
  v_phone text := trim(coalesce(payload ->> 'phone', ''));
  v_table text := nullif(trim(coalesce(payload ->> 'table_number', '')), '');
  v_notes text := trim(coalesce(payload ->> 'notes', ''));
  v_address jsonb;
  v_request uuid := (payload ->> 'request_id')::uuid;
  v_day date := (now() at time zone 'America/Sao_Paulo')::date;
  v_number integer;
  created public.orders;
begin
  if uid is null then
    raise exception 'Faça login para continuar.';
  end if;
  -- Um pedido por vez para cada cliente: evita duplicidade em cliques repetidos
  perform pg_advisory_xact_lock(hashtext(uid::text));

  if v_request is null then
    raise exception 'Pedido inválido.';
  end if;
  select * into existing from public.orders where request_id = v_request and customer_id = uid;
  if found then
    return jsonb_build_object('id', existing.id, 'daily_number', existing.daily_number,
      'tracking_token', existing.tracking_token, 'total', existing.total);
  end if;

  select * into profile from public.profiles where id = uid;
  select * into settings from public.store_settings where id = 1;
  if not coalesce(settings.is_open, false) then
    raise exception 'A loja está fechada no momento.';
  end if;

  if (select count(*) from public.orders
      where customer_id = uid and created_at > now() - interval '10 minutes') >= 5
     and not public.is_staff() then
    raise exception 'Muitos pedidos em sequência. Aguarde alguns minutos.';
  end if;

  if v_type is null or v_type not in ('delivery', 'pickup', 'dine_in') then
    raise exception 'Tipo de pedido inválido.';
  end if;
  if v_payment is null or v_payment not in ('pix', 'credit', 'cash') then
    raise exception 'Forma de pagamento inválida.';
  end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) not between 10 and 11 or length(v_phone) > 20 then
    raise exception 'Informe um telefone válido.';
  end if;
  if length(v_notes) > 500 then
    raise exception 'Observação muito longa.';
  end if;

  if v_type = 'dine_in' then
    if v_table is null or length(v_table) > 10 then
      raise exception 'Informe o número da mesa.';
    end if;
  else
    v_table := null;
  end if;

  if v_type = 'delivery' then
    v_address := jsonb_build_object(
      'cep', trim(coalesce(payload #>> '{address,cep}', '')),
      'street', trim(coalesce(payload #>> '{address,street}', '')),
      'number', trim(coalesce(payload #>> '{address,number}', '')),
      'neighborhood', trim(coalesce(payload #>> '{address,neighborhood}', '')),
      'complement', trim(coalesce(payload #>> '{address,complement}', ''))
    );
    if v_address ->> 'cep' = '' or v_address ->> 'street' = ''
       or v_address ->> 'number' = '' or v_address ->> 'neighborhood' = '' then
      raise exception 'Preencha o endereço de entrega.';
    end if;
    if length(v_address::text) > 600 then
      raise exception 'Endereço muito longo.';
    end if;
    v_fee := settings.delivery_fee;
  end if;

  if jsonb_typeof(payload -> 'items') is distinct from 'array'
     or jsonb_array_length(payload -> 'items') not between 1 and 50 then
    raise exception 'Carrinho vazio ou grande demais.';
  end if;

  for item in select * from jsonb_array_elements(payload -> 'items') loop
    item_quantity := (item ->> 'quantity')::integer;
    if item_quantity is null or item_quantity not between 1 and 50 then
      raise exception 'Quantidade inválida.';
    end if;
    if length(coalesce(item ->> 'observation', '')) > 300 then
      raise exception 'Observação muito longa.';
    end if;

    select * into product from public.products
    where id = (item ->> 'product_id')::bigint and available;
    if not found then
      raise exception using errcode = 'RT001', message = 'Um item do carrinho não está mais disponível.';
    end if;

    unit := product.price;
    free_left := public.free_sauce_count(product.description);
    item_extras := '[]'::jsonb;

    if jsonb_array_length(coalesce(item -> 'extras', '[]'::jsonb)) > 0
       and product.category_id = 'bebidas' then
      raise exception 'Bebidas não aceitam adicionais.';
    end if;

    for chosen in select * from jsonb_array_elements(coalesce(item -> 'extras', '[]'::jsonb)) loop
      extra_quantity := (chosen ->> 'quantity')::integer;
      if extra_quantity is null or extra_quantity not between 1 and 20 then
        raise exception 'Quantidade de adicional inválida.';
      end if;
      select * into extra from public.extras where id = chosen ->> 'id' and active;
      if not found then
        raise exception using errcode = 'RT001', message = 'Um adicional do carrinho não está mais disponível.';
      end if;
      free_used := 0;
      if extra.type = 'sauce' then
        free_used := least(free_left, extra_quantity);
        free_left := free_left - free_used;
      end if;
      unit := unit + extra.price * (extra_quantity - free_used);
      item_extras := item_extras || jsonb_build_object(
        'id', extra.id, 'name', extra.name, 'price', extra.price, 'quantity', extra_quantity);
    end loop;

    v_subtotal := v_subtotal + unit * item_quantity;
    priced := priced || jsonb_build_object(
      'product_id', product.id, 'product_name', product.name, 'unit_price', unit,
      'quantity', item_quantity, 'extras', item_extras,
      'observation', trim(coalesce(item ->> 'observation', '')));
  end loop;

  if v_type = 'delivery' and v_subtotal < settings.min_order then
    raise exception 'O pedido mínimo para entrega é R$ %.', replace(settings.min_order::text, '.', ',');
  end if;

  if coalesce(trim(payload ->> 'coupon'), '') <> '' then
    -- Trava o cupom para respeitar o limite de usos
    perform 1 from public.coupons where code = upper(trim(payload ->> 'coupon')) for update;
    coupon := public.find_coupon(payload ->> 'coupon');
    if coupon.code is null then
      raise exception using errcode = 'RT001', message = 'Cupom inválido ou expirado.';
    end if;
    v_discount := round(v_subtotal * coupon.rate, 2);
  end if;

  v_total := v_subtotal - v_discount + v_fee;

  -- O cliente nunca é cobrado por um valor diferente do que viu
  if abs(v_total - coalesce((payload ->> 'expected_total')::numeric, -1)) > 0.01 then
    raise exception using errcode = 'RT001', message = 'Os preços mudaram. Confira o novo total.';
  end if;

  if v_payment = 'cash' then
    v_change := (payload ->> 'change_for')::numeric;
    if v_change < v_total then
      raise exception 'O valor para troco é menor que o total.';
    end if;
  end if;

  insert into public.order_counters as c (day, last_number) values (v_day, 1)
  on conflict (day) do update set last_number = c.last_number + 1
  returning c.last_number into v_number;

  insert into public.orders (
    order_date, daily_number, customer_id, customer_name, customer_phone, type, table_number,
    address, payment_method, change_for, subtotal, discount, delivery_fee, total, coupon_code,
    notes, request_id
  ) values (
    v_day, v_number, uid, coalesce(nullif(profile.name, ''), 'Cliente'), v_phone, v_type, v_table,
    v_address, v_payment, v_change, v_subtotal, v_discount, v_fee, v_total, coupon.code,
    v_notes, v_request
  ) returning * into created;

  insert into public.order_items (order_id, product_id, product_name, unit_price, quantity, extras, observation)
  select created.id, r.product_id, r.product_name, r.unit_price, r.quantity, r.extras, r.observation
  from jsonb_to_recordset(priced) as r(
    product_id bigint, product_name text, unit_price numeric, quantity integer, extras jsonb, observation text);

  if coupon.code is not null then
    update public.coupons set uses = uses + 1 where code = coupon.code;
  end if;

  return jsonb_build_object('id', created.id, 'daily_number', created.daily_number,
    'tracking_token', created.tracking_token, 'total', created.total);
end;
$$;

revoke execute on function public.create_order(jsonb) from public, anon;
grant execute on function public.create_order(jsonb) to authenticated;

-- Acompanhamento pelo link: sem nome, telefone nem endereço
create function public.track_order(token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'daily_number', o.daily_number,
    'status', o.status,
    'type', o.type,
    'total', o.total,
    'created_at', o.created_at,
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.product_name, 'quantity', i.quantity) order by i.id), '[]'::jsonb)
              from public.order_items i where i.order_id = o.id)
  )
  from public.orders o where o.tracking_token = token;
$$;

-- Pedido encerrado não volta para a fila
create function public.guard_order_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status in ('Entregue', 'Retirado', 'Servido', 'Cancelado') and new.status <> old.status then
    raise exception 'Pedido já encerrado.';
  end if;
  return new;
end;
$$;

create trigger orders_status_guard before update of status on public.orders
  for each row execute function public.guard_order_status();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;
