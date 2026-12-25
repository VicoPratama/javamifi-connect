import type { Metadata } from "next";
import { CategoriesManager } from "@/components/admin/categories-manager";
import { requireAdminPage } from "@/lib/auth/page";
import { listCategories } from "@/services/admin";
export const metadata: Metadata = { title: "Categories" };
export default async function Page() { return <CategoriesManager categories={await listCategories(await requireAdminPage())} />; }
