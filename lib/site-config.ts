export interface NavLink {
  label: string;
  href: string;
}

export interface SiteServiceItem {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  category: "design" | "development";
}

export interface SiteConfig {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  domain: string;
  logo: {
    full: string;
    mark: string;
    ogDefault: string;
    alt: string;
  };
  contact: {
    email: string;
    notificationsEmail: string;
    phone: string;
    whatsapp: string;
    whatsappUrl: string;
    hours: string;
  };
  socials: {
    instagram: string;
    linkedin: string;
    twitter: string;
    behance: string;
    github: string;
  };
  services: SiteServiceItem[];
  navLinks: NavLink[];
  footerQuickLinks: NavLink[];
}

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
  "https://krevadigital.vercel.app";

export const SITE_CONFIG: SiteConfig = {
  name: "Kreva Digital",
  shortName: "Kreva",
  tagline: "Brand identity, design & custom software built to stand out.",
  description:
    "Kreva Digital is a full-service creative and engineering studio partnering with ambitious businesses to craft memorable brands, tactile print collateral, and high-performing websites and software.",
  domain: appUrl,
  logo: {
    full: "/brand/kreva-logo.png",
    mark: "/brand/kreva-mark.png",
    ogDefault: "/brand/og-default.png",
    alt: "Kreva Digital logo",
  },
  contact: {
    email: "hello@krevadigital.com",
    notificationsEmail: "notifications@krevadigital.com",
    phone: "+1 (555) 234-8910",
    whatsapp: "+1 555 234 8910",
    whatsappUrl:
      "https://wa.me/15552348910?text=Hi%20Kreva%20Digital%2C%20I%20would%20like%20to%20discuss%20a%20project.",
    hours: "Mon - Fri, 09:00 - 18:00",
  },
  socials: {
    instagram: "https://instagram.com/krevadigital",
    linkedin: "https://linkedin.com/company/krevadigital",
    twitter: "https://x.com/krevadigital",
    behance: "https://behance.net/krevadigital",
    github: "https://github.com/krevadigital",
  },
  services: [
    {
      id: "srv-1",
      title: "Branding & Brand Identity",
      slug: "branding-brand-identity",
      shortDescription:
        "Complete visual identity systems, brand positioning, typography guidelines, and cohesive assets engineered to elevate market perception.",
      category: "design",
    },
    {
      id: "srv-2",
      title: "Logo Design",
      slug: "logo-design",
      shortDescription:
        "Distinctive, scalable marks and custom wordmarks crafted with geometric clarity so your brand is unmistakable everywhere.",
      category: "design",
    },
    {
      id: "srv-3",
      title: "Catalog Design",
      slug: "catalog-design",
      shortDescription:
        "Structured editorial product catalogs and lookbooks blending clean grids, compelling imagery, and print-ready production.",
      category: "design",
    },
    {
      id: "srv-4",
      title: "Brochure Design",
      slug: "brochure-design",
      shortDescription:
        "Persuasive marketing brochures, company profiles, and sales collateral designed for clarity, authority, and conversion.",
      category: "design",
    },
    {
      id: "srv-5",
      title: "Custom Software Development",
      slug: "custom-software-development",
      shortDescription:
        "Tailored web applications, client portals, and internal workflow tools engineered for reliability, speed, and security.",
      category: "development",
    },
    {
      id: "srv-6",
      title: "Website Development",
      slug: "website-development",
      shortDescription:
        "Fast, responsive, SEO-ready websites built on modern React and Next.js architecture that convert visitors into leads.",
      category: "development",
    },
  ],
  navLinks: [
    { label: "Services", href: "/services" },
    { label: "Work", href: "/portfolio" },
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],
  footerQuickLinks: [
    { label: "Home", href: "/" },
    { label: "Services", href: "/services" },
    { label: "Work", href: "/portfolio" },
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],
};
