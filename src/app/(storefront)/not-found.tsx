import Link from "next/link";
import { MessagePage } from "@/components/layout/message-page";
import { Button } from "@/components/ui/button";
export default function NotFound() {
  return <MessagePage title="This page is off the map" text="The link may be old, or the plan or destination is no longer on sale."><Button asChild><Link href="/destinations">See destinations</Link></Button><Button asChild variant="outline"><Link href="/products">Browse plans</Link></Button></MessagePage>;
}
