import type { Metadata } from "next";
import { ContentManager } from "@/components/admin/content-manager";
import { requireAdminPage } from "@/lib/auth/page";
import { getContent } from "@/services/admin";
export const metadata: Metadata = { title: "Content" };
export default async function Page() { return <ContentManager {...await getContent(await requireAdminPage())} />; }
