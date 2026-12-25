import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "@/components/layout/logo";
import { MessagePage } from "@/components/layout/message-page";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  await connection();
  return <main className="flex flex-1 flex-col"><div className="page pt-6"><Logo /></div><MessagePage title="This page is off the map" text="The link may be old, or the plan or destination is no longer on sale."><Button asChild><Link href="/">Go to the homepage</Link></Button><Button asChild variant="outline"><Link href="/destinations">See destinations</Link></Button></MessagePage></main>;
}
