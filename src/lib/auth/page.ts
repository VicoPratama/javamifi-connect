import "server-only";
import { redirect } from "next/navigation";
import { getSession, type Session } from "./index";

/** Guard for every CMS page. Layouts can render in parallel with pages, so each page checks for itself. */
export async function requireAdminPage(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "admin") redirect("/account");
  return session;
}
