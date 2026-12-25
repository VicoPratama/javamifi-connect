import type { Metadata } from "next";
import { PageHead } from "@/components/admin/parts";
import { ProductForm } from "@/components/admin/product-form";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { requireAdminPage } from "@/lib/auth/page";
import { listCategories, listDestinations } from "@/services/admin";

export const metadata: Metadata = { title: "New product" };
export default async function NewProductPage() {
  const admin = await requireAdminPage();
  const [categories, destinations] = await Promise.all([listCategories(admin), listDestinations(admin)]);
  return <><Breadcrumbs className="mb-3 text-fg-2" items={[{ label: "Products", href: "/admin/products" }, { label: "New product" }]} /><PageHead title="New product" /><ProductForm categories={categories} destinations={destinations.map(({ code, name }) => ({ code, name }))} /></>;
}
