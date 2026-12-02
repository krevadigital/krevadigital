import { SITE_CONFIG } from "@/lib/site-config";

export interface BreadcrumbCrumb {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbCrumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.path === "/" ? SITE_CONFIG.domain : `${SITE_CONFIG.domain}${item.path}`,
    })),
  };
}
