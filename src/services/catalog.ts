import "server-only";
import { cache } from "react";
import { db, type Tx } from "@/lib/db";
import type { Category, Destination, Product } from "@/types";

const PRODUCT_SQL = `
  select p.id, p.slug, p.name, p.tagline, p.description, p.image_url as "imageUrl", p.badge,
    c.id as "categoryId", c.slug as "categorySlug", c.name as "categoryName", c.is_physical as "isPhysical",
    p.network_provider as "networkProvider", p.network_type as "networkType", p.hotspot, p.features,
    p.activation_steps as "activationSteps", p.supported_devices as "supportedDevices", p.stock, p.status,
    p.is_featured as "isFeatured", p.sort_order as "sortOrder", p.is_demo as "isDemo",
    coalesce((select jsonb_agg(jsonb_build_object('code', d.code, 'name', d.name, 'isPrimary', pd.is_primary)
        order by pd.is_primary desc, d.sort_order)
      from public.product_destinations pd join public.destinations d on d.id = pd.destination_id
      where pd.product_id = p.id), '[]') as destinations,
    coalesce((select jsonb_agg(jsonb_build_object('id', v.id, 'dataGb', v.data_gb, 'validityDays', v.validity_days,
        'price', v.price, 'isDefault', v.is_default) order by v.data_gb nulls last, v.validity_days)
      from public.product_variants v where v.product_id = p.id and v.is_active), '[]') as variants
  from public.products p join public.categories c on c.id = p.category_id`;

const DESTINATION_SQL = `
  select d.id, d.code, d.iso_numeric as "isoNumeric", d.name, d.region, d.capital, d.currency_code as "currencyCode",
    d.headline, d.description, d.cities, d.image_url as "imageUrl", d.network_provider as "networkProvider",
    d.network_type as "networkType", d.latitude::float8 as latitude, d.longitude::float8 as longitude,
    d.is_featured as "isFeatured", d.is_popular as "isPopular", d.status, d.sort_order as "sortOrder", d.is_demo as "isDemo",
    coalesce(s.product_count, 0)::int as "productCount", s.starting_price::float8 as "startingPrice",
    coalesce(s.categories, '[]') as categories
  from public.destinations d
  left join lateral (
    select count(distinct p.id) as product_count, min(v.price) as starting_price, jsonb_agg(distinct c.slug) as categories
    from public.product_destinations pd
    join public.products p on p.id = pd.product_id and p.status = 'active'
    join public.categories c on c.id = p.category_id and c.is_active
    join public.product_variants v on v.product_id = p.id and v.is_active
    where pd.destination_id = d.id
  ) s on true`;

const CATEGORY_SQL = `
  select c.id, c.slug, c.name, c.description, c.is_physical as "isPhysical", c.is_active as "isActive",
    c.sort_order as "sortOrder", (select count(*)::int from public.products p where p.category_id = c.id) as "productCount"
  from public.categories c order by c.sort_order, c.name`;

/** Queries shared by the storefront (anon) and the CMS (admin). RLS decides what each one sees. */
export const catalogQueries = {
  products: (tx: Tx) => tx.query<Product>(`${PRODUCT_SQL} order by p.sort_order, p.name`),
  productsByVariant: (tx: Tx, variantIds: string[]) =>
    tx.query<Product>(
      `${PRODUCT_SQL} where p.status = 'active' and c.is_active and p.id in
        (select product_id from public.product_variants where id = any(string_to_array($1, ',')::uuid[]))`,
      [variantIds.join(",")],
    ),
  product: async (tx: Tx, column: "slug" | "id", value: string) =>
    (await tx.query<Product>(`${PRODUCT_SQL} where p.${column} = $1`, [value]))[0] ?? null,
  destinations: (tx: Tx) => tx.query<Destination>(`${DESTINATION_SQL} order by d.sort_order, d.name`),
  destination: async (tx: Tx, code: string) =>
    (await tx.query<Destination>(`${DESTINATION_SQL} where d.code = $1`, [code.toUpperCase()]))[0] ?? null,
  categories: (tx: Tx) => tx.query<Category>(CATEGORY_SQL),
};

const purchasable = (product: Product) => product.variants.length > 0;

export const getProducts = cache(async () => (await db.anon(catalogQueries.products)).filter(purchasable));
export const getProduct = cache((slug: string) => db.anon((tx) => catalogQueries.product(tx, "slug", slug)));
export const getDestinations = cache(() => db.anon(catalogQueries.destinations));
export const getDestination = cache((code: string) => db.anon((tx) => catalogQueries.destination(tx, code)));
export const getCategories = cache(() => db.anon(catalogQueries.categories));
