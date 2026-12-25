import type { MetadataRoute } from "next";
import { appUrl } from "@/config/env";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/checkout", "/cart", "/account"] }, sitemap: `${appUrl()}/sitemap.xml` };
}
