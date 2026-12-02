import { MetadataRoute } from "next";
import { AGENCY_CONFIG } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/admin", "/api/"],
      },
      {
        userAgent: "GPTBot",
        disallow: ["/admin/", "/api/"],
      },
    ],
    sitemap: `${AGENCY_CONFIG.domain}/sitemap.xml`,
    host: AGENCY_CONFIG.domain,
  };
}
