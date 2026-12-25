import { PGlite } from "@electric-sql/pglite";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect, it } from "vitest";

const root = path.resolve("supabase");
const sql = (file: string) => readFile(path.join(root, file), "utf8");

it("moves a database that was priced in dollars to rupiah without changing what customers were charged", async () => {
  const pg = await PGlite.create();
  const run = async (file: string) => { await pg.exec(await sql(file)); };
  for (const file of (await readdir(path.join(root, "local"))).filter((f) => f.endsWith(".sql")).sort()) await run(`local/${file}`);
  const files = (await readdir(path.join(root, "migrations"))).sort();
  const at = files.findIndex((f) => f.includes("rupiah"));
  for (const file of files.slice(0, at)) await run(`migrations/${file}`);

  await pg.exec(`
    insert into public.categories (slug, name, is_physical) values ('esim', 'eSIM', false);
    insert into public.products (category_id, slug, name, image_url, status) select id, 'old-esim', 'Old eSIM', '/x.webp', 'active' from public.categories;
    insert into public.product_variants (product_id, data_gb, validity_days, price, is_default) select id, 5, 7, 7.50, true from public.products;
    insert into public.coupons (code, percent_off, min_subtotal) values ('GROUP20', 20, 80);
    insert into public.orders (reference, customer_name, customer_email, customer_phone, subtotal, discount, total) values ('JM-OLD-1', 'A', 'a@example.com', '1', 31, 4.65, 26.35);
    insert into public.order_items (order_id, product_name, category_slug, validity_days, unit_price, quantity, line_total) select id, 'Old eSIM', 'esim', 7, 15.5, 2, 31 from public.orders;
    insert into public.payments (order_id, provider, transaction_ref, amount, charge_amount, fx_rate, fx_source) select id, 'mock', 'JM-OLD-1-a', 26.35, 485604, 18429, 'test' from public.orders;`);
  for (const file of files.slice(at)) await run(`migrations/${file}`);

  const one = async (query: string) => (await pg.query<Record<string, unknown>>(query)).rows[0];
  expect(await one("select price::float8 as price from public.product_variants")).toEqual({ price: 120_000 });
  expect(await one("select min_subtotal::float8 as min from public.coupons")).toEqual({ min: 1_000_000 });
  expect(await one("select currency, total::float8 as total, (subtotal - discount)::float8 as net from public.orders")).toEqual({ currency: "IDR", total: 485_604, net: 485_604 });
  expect(await one("select unit_price::float8 as unit, line_total::float8 as line from public.order_items")).toEqual({ unit: 285_650, line: 571_300 });
  expect(await one("select amount::float8 as amount, charge_amount::float8 as charged, currency from public.payments")).toEqual({ amount: 485_604, charged: 485_604, currency: "IDR" });
  await pg.close();
});
