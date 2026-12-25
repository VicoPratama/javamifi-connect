import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/admin/parts";
import { ProductsTable } from "@/components/admin/products-table";
import { Button } from "@/components/ui/button";
import { requireAdminPage } from "@/lib/auth/page";
import { plural } from "@/lib/utils";
import { listCategories, listProducts } from "@/services/admin";

export const metadata: Metadata = { title: "Products" };
export default async function ProductsPage() {
  const admin = await requireAdminPage();
  const [products, categories] = await Promise.all([listProducts(admin), listCategories(admin)]);
  return <><PageHead title="Products" text={plural(products.length, "product")}><Button asChild><Link href="/admin/products/new"><Plus className="size-4" />New product</Link></Button></PageHead><ProductsTable products={products} categories={categories} /></>;
}
