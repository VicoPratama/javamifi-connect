import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageHead } from "@/components/admin/parts";
import { ProductForm } from "@/components/admin/product-form";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { requireAdminPage } from "@/lib/auth/page";
import { ApiError } from "@/lib/utils/api";
import { getProductById, listCategories, listDestinations } from "@/services/admin";

export const metadata: Metadata = { title: "Edit product" };
export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminPage();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const product = await getProductById(admin, id).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  const [categories, destinations] = await Promise.all([listCategories(admin), listDestinations(admin)]);
  return <><Breadcrumbs className="mb-3 text-fg-2" items={[{ label: "Products", href: "/admin/products" }, { label: product.name }]} /><PageHead title={product.name} text={product.isDemo ? "Demonstration product" : undefined} /><ProductForm product={product} categories={categories} destinations={destinations.map(({ code, name }) => ({ code, name }))} /></>;
}
