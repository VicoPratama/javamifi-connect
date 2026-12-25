"use client";
import Link from "next/link";
import { MessagePage } from "@/components/layout/message-page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="flex flex-1 flex-col"><MessagePage title="This page did not load" text={`The store could not reach its data. Try again in a moment. If you run this site, check the server log and database settings.${error.digest ? ` Error ${error.digest}.` : ""}`}><Button onClick={reset}>Try again</Button><Button asChild variant="outline"><Link href="/">Go to the homepage</Link></Button></MessagePage></main>;
}
