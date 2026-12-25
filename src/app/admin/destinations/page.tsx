import type { Metadata } from "next";
import { DestinationsManager } from "@/components/admin/destinations-manager";
import { requireAdminPage } from "@/lib/auth/page";
import { listDestinations } from "@/services/admin";
export const metadata: Metadata = { title: "Destinations" };
export default async function Page() { return <DestinationsManager destinations={await listDestinations(await requireAdminPage())} />; }
