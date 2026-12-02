import { prisma } from "@/lib/prisma";
import { ContentStatus, HireRole, Prisma } from "@prisma/client";
import { SITE_CONFIG } from "@/lib/site-config";
import {
  FALLBACK_SERVICES,
  FALLBACK_PROJECTS,
  FALLBACK_TESTIMONIALS,
  FALLBACK_POSTS,
  CLIENT_LOGOS,
  STUDIO_TEAM,
} from "./fallback-data";

export {
  FALLBACK_SERVICES,
  FALLBACK_PROJECTS,
  FALLBACK_TESTIMONIALS,
  FALLBACK_POSTS,
  CLIENT_LOGOS,
  STUDIO_TEAM,
};

export const FALLBACK_CATEGORIES = [
  { id: "cat-1", name: "Branding", slug: "branding", description: "Holistic brand architecture and visual systems.", metaTitle: "Branding Design Services | Kreva Digital", metaDescription: "Brand positioning and visual design systems." },
  { id: "cat-2", name: "Logo Design", slug: "logo-design", description: "Iconic marks and bespoke logotypes.", metaTitle: "Bespoke Logo Design | Kreva Digital", metaDescription: "Marks and wordmarks designed with geometric rigor." },
  { id: "cat-3", name: "Catalog Design", slug: "catalog-design", description: "Editorial print publications and lookbooks.", metaTitle: "Luxury Catalog Design | Kreva Digital", metaDescription: "Editorial publications and lookbooks." },
  { id: "cat-4", name: "Brochure Design", slug: "brochure-design", description: "Tactile corporate folios and literature.", metaTitle: "Corporate Brochure Design | Kreva Digital", metaDescription: "Tactile marketing brochures and corporate folios." },
  { id: "cat-5", name: "Custom Software", slug: "custom-software", description: "Scalable cloud platforms and web systems.", metaTitle: "Custom Software Engineering | Kreva Digital", metaDescription: "Custom cloud software and web platforms." },
  { id: "cat-6", name: "Website Development", slug: "website-development", description: "High-performance Next.js flagships.", metaTitle: "Website Development | Kreva Digital", metaDescription: "Next.js web applications engineered for performance." },
];

export async function getCategories() {
  try {
    const cats = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: {
          select: { projects: true },
        },
      },
    });
    if (cats.length > 0) return cats;
  } catch {}
  return FALLBACK_CATEGORIES;
}

export async function getCategoryBySlug(slug: string) {
  try {
    const cat = await prisma.category.findUnique({
      where: { slug },
    });
    if (cat) return cat;
  } catch {}
  return FALLBACK_CATEGORIES.find((c) => c.slug === slug) || null;
}

export async function getAllProjects(categorySlug?: string, serviceSlug?: string) {
  let serviceTitleMatch: string | null = null;
  if (serviceSlug && serviceSlug !== "all") {
    const srv = await getServiceBySlug(serviceSlug, { allowDraftOrArchived: true });
    if (srv) serviceTitleMatch = srv.title;
  }

  try {
    const whereClause: Prisma.ProjectWhereInput = {
      status: ContentStatus.PUBLISHED,
    };

    if (categorySlug && categorySlug !== "all") {
      whereClause.categories = {
        some: {
          category: {
            slug: categorySlug,
          },
        },
      };
    }

    const projects = await prisma.project.findMany({
      where: whereClause,
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        categories: { include: { category: true } },
        services: { include: { service: true } },
      },
      orderBy: { sortOrder: "asc" },
    });

    if (projects.length > 0) {
      let mapped = projects.map((p) => {
        const linkedServices = p.services
          .filter((ps) => ps.service.status !== ContentStatus.ARCHIVED)
          .map((ps) => ({
            id: ps.service.id,
            title: ps.service.title,
            slug: ps.service.slug,
          }));
        const fallbackTitles = Array.isArray(p.servicesProvided)
          ? (p.servicesProvided as string[])
          : [];
        return {
          id: p.id,
          title: p.title,
          slug: p.slug,
          clientName: p.clientName,
          year: p.year,
          shortDescription: p.shortDescription,
          description: p.description,
          challenge: p.challenge,
          solution: p.solution,
          result: p.result,
          projectUrl: p.projectUrl,
          services: linkedServices,
          servicesProvided:
            linkedServices.length > 0
              ? linkedServices.map((s) => s.title)
              : fallbackTitles,
          coverImage:
            p.images.find((img) => img.isCover)?.url ||
            p.images[0]?.url ||
            FALLBACK_PROJECTS[0].coverImage,
          images: p.images,
          categories: p.categories.map((c) => ({
            name: c.category.name,
            slug: c.category.slug,
          })),
          metaTitle: p.metaTitle,
          metaDescription: p.metaDescription,
        };
      });

      if (serviceSlug && serviceSlug !== "all") {
        const needle = (serviceTitleMatch || serviceSlug).toLowerCase();
        mapped = mapped.filter(
          (p) =>
            p.services.some((s) => s.slug === serviceSlug) ||
            p.servicesProvided.some(
              (s) =>
                s.toLowerCase() === needle ||
                s.toLowerCase().includes(needle) ||
                needle.includes(s.toLowerCase())
            ) ||
            p.categories.some((c) => c.slug === serviceSlug)
        );
      }

      return mapped;
    }
  } catch {}

  let fallback = FALLBACK_PROJECTS;
  if (categorySlug && categorySlug !== "all") {
    fallback = fallback.filter((p) =>
      p.categories.some((c) => c.slug === categorySlug)
    );
  }
  if (serviceSlug && serviceSlug !== "all") {
    const needle = (serviceTitleMatch || serviceSlug).toLowerCase();
    fallback = fallback.filter(
      (p) =>
        p.services.some((s) => s.slug === serviceSlug) ||
        p.servicesProvided.some(
          (s) =>
            s.toLowerCase().includes(needle) ||
            needle.includes(s.toLowerCase())
        ) ||
        p.categories.some((c) => c.slug === serviceSlug)
    );
  }
  return fallback;
}

export async function getFeaturedProjects() {
  const all = await getAllProjects();
  return all.slice(0, 6);
}

export async function getProjectsForService(serviceSlug: string) {
  return getAllProjects(undefined, serviceSlug);
}

export async function getProjectBySlug(slug: string) {
  try {
    const p = await prisma.project.findUnique({
      where: { slug },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        categories: { include: { category: true } },
        services: { include: { service: true } },
      },
    });

    if (p) {
      const linkedServices = p.services
        .filter((ps) => ps.service.status !== ContentStatus.ARCHIVED)
        .map((ps) => ({
          id: ps.service.id,
          title: ps.service.title,
          slug: ps.service.slug,
        }));
      const fallbackTitles = Array.isArray(p.servicesProvided)
        ? (p.servicesProvided as string[])
        : [];
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        clientName: p.clientName,
        year: p.year,
        shortDescription: p.shortDescription,
        description: p.description,
        challenge: p.challenge,
        solution: p.solution,
        result: p.result,
        projectUrl: p.projectUrl,
        services: linkedServices,
        servicesProvided:
          linkedServices.length > 0
            ? linkedServices.map((s) => s.title)
            : fallbackTitles,
        coverImage:
          p.images.find((img) => img.isCover)?.url ||
          p.images[0]?.url ||
          FALLBACK_PROJECTS[0].coverImage,
        images: p.images,
        categories: p.categories.map((c) => ({
          name: c.category.name,
          slug: c.category.slug,
        })),
        metaTitle: p.metaTitle,
        metaDescription: p.metaDescription,
      };
    }
  } catch {}

  const fallback = FALLBACK_PROJECTS.find((p) => p.slug === slug);
  return fallback || null;
}

export interface ServiceItemDTO {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  deliverables: string[];
  faqs: { question: string; answer: string }[];
  icon: string | null;
  imageUrl: string | null;
  hireRole: HireRole;
  hireLabel: string | null;
  sortOrder: number;
  status: ContentStatus;
  metaTitle: string | null;
  metaDescription: string | null;
  updatedAt?: Date;
}

export async function getAllServices(): Promise<ServiceItemDTO[]> {
  try {
    const services = await prisma.service.findMany({
      where: { status: ContentStatus.PUBLISHED },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    if (services.length > 0) {
      return services.map((s) => ({
        id: s.id,
        title: s.title,
        slug: s.slug,
        shortDescription: s.shortDescription,
        description: s.description,
        deliverables: Array.isArray(s.deliverables)
          ? (s.deliverables as string[])
          : [],
        faqs: Array.isArray(s.faqs)
          ? (s.faqs as { question: string; answer: string }[])
          : [],
        icon: s.icon,
        imageUrl: s.imageUrl,
        hireRole: s.hireRole,
        hireLabel: s.hireLabel,
        sortOrder: s.sortOrder,
        status: s.status,
        metaTitle: s.metaTitle,
        metaDescription: s.metaDescription,
        updatedAt: s.updatedAt,
      }));
    }
  } catch {}
  return FALLBACK_SERVICES;
}

export async function getAdminServices(): Promise<
  Array<ServiceItemDTO & { linkedProjectCount: number }>
> {
  try {
    const [services, projects] = await Promise.all([
      prisma.service.findMany({
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          projects: { select: { projectId: true } },
        },
      }),
      prisma.project.findMany({
        select: { id: true, servicesProvided: true },
      }),
    ]);

    return services.map((s) => {
      const titleLower = s.title.toLowerCase();
      const slugLower = s.slug.toLowerCase();
      const firstWord = titleLower.split(" ")[0];
      const linkedIds = new Set(s.projects.map((ps) => ps.projectId));

      for (const p of projects) {
        if (linkedIds.has(p.id)) continue;
        const list = Array.isArray(p.servicesProvided)
          ? (p.servicesProvided as string[])
          : [];
        const matches = list.some((item) => {
          const itemLower = item.toLowerCase();
          return (
            itemLower === titleLower ||
            itemLower === slugLower ||
            titleLower.includes(itemLower) ||
            (firstWord.length > 3 && itemLower.includes(firstWord))
          );
        });
        if (matches) linkedIds.add(p.id);
      }

      const linkedCount = linkedIds.size;

      return {
        id: s.id,
        title: s.title,
        slug: s.slug,
        shortDescription: s.shortDescription,
        description: s.description,
        deliverables: Array.isArray(s.deliverables)
          ? (s.deliverables as string[])
          : [],
        faqs: Array.isArray(s.faqs)
          ? (s.faqs as { question: string; answer: string }[])
          : [],
        icon: s.icon,
        imageUrl: s.imageUrl,
        hireRole: s.hireRole,
        hireLabel: s.hireLabel,
        sortOrder: s.sortOrder,
        status: s.status,
        metaTitle: s.metaTitle,
        metaDescription: s.metaDescription,
        updatedAt: s.updatedAt,
        linkedProjectCount: linkedCount,
      };
    });
  } catch {
    return FALLBACK_SERVICES.map((s) => ({ ...s, linkedProjectCount: 0 }));
  }
}

export async function getServiceBySlug(
  slug: string,
  options: { allowDraftOrArchived?: boolean } = {}
): Promise<ServiceItemDTO | null> {
  try {
    const s = await prisma.service.findUnique({
      where: { slug },
    });
    if (s && (options.allowDraftOrArchived || s.status === ContentStatus.PUBLISHED)) {
      return {
        id: s.id,
        title: s.title,
        slug: s.slug,
        shortDescription: s.shortDescription,
        description: s.description,
        deliverables: Array.isArray(s.deliverables)
          ? (s.deliverables as string[])
          : [],
        faqs: Array.isArray(s.faqs)
          ? (s.faqs as { question: string; answer: string }[])
          : [],
        icon: s.icon,
        imageUrl: s.imageUrl,
        hireRole: s.hireRole,
        hireLabel: s.hireLabel,
        sortOrder: s.sortOrder,
        status: s.status,
        metaTitle: s.metaTitle,
        metaDescription: s.metaDescription,
        updatedAt: s.updatedAt,
      };
    }
    return null;
  } catch {}
  return FALLBACK_SERVICES.find((s) => s.slug === slug) || null;
}

export async function resolveServiceRedirectPath(
  slug: string
): Promise<string | null> {
  try {
    let currentPath = `/services/${slug}`;
    for (let depth = 0; depth < 3; depth += 1) {
      const redirectRow = await prisma.urlRedirect.findUnique({
        where: { fromPath: currentPath },
      });
      if (!redirectRow) {
        return depth > 0 ? currentPath : null;
      }
      if (redirectRow.toPath === currentPath) return null;
      currentPath = redirectRow.toPath;
    }
    return currentPath;
  } catch {
    return null;
  }
}

export interface TestimonialItemDTO {
  id: string;
  clientName: string;
  clientRole: string;
  company: string;
  clientPhoto: string | null;
  photoAlt: string | null;
  quote: string;
  rating: number | null;
  featured: boolean;
  status: ContentStatus;
  sortOrder: number;
}

export interface ClientItemDTO {
  id: string;
  name: string;
  logoUrl: string;
  logoAlt: string | null;
  websiteUrl: string | null;
  location: string | null;
  status: ContentStatus;
  sortOrder: number;
}

export async function getTestimonials(): Promise<TestimonialItemDTO[]> {
  try {
    const [published, total] = await Promise.all([
      prisma.testimonial.findMany({
        where: { status: ContentStatus.PUBLISHED },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.testimonial.count(),
    ]);
    if (total > 0) {
      return published.map((t) => ({
        id: t.id,
        clientName: t.clientName,
        clientRole: t.clientRole,
        company: t.company,
        clientPhoto: t.clientPhoto,
        photoAlt: t.photoAlt,
        quote: t.quote,
        rating: t.rating,
        featured: t.featured,
        status: t.status,
        sortOrder: t.sortOrder,
      }));
    }
  } catch {}
  return FALLBACK_TESTIMONIALS;
}

export async function getClients(): Promise<ClientItemDTO[]> {
  try {
    const [published, total] = await Promise.all([
      prisma.client.findMany({
        where: { status: ContentStatus.PUBLISHED },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.client.count(),
    ]);
    if (total > 0) {
      return published.map((c) => ({
        id: c.id,
        name: c.name,
        logoUrl: c.logoUrl,
        logoAlt: c.logoAlt,
        websiteUrl: c.websiteUrl,
        location: c.location,
        status: c.status,
        sortOrder: c.sortOrder,
      }));
    }
  } catch {}
  return CLIENT_LOGOS;
}

// ─── BLOG / INSIGHTS DATA FUNCTIONS ─────────────────────────────

export async function getAllPosts(tagSlug?: string) {
  try {
    const whereClause: Prisma.PostWhereInput = {
      status: ContentStatus.PUBLISHED,
    };

    if (tagSlug && tagSlug !== "all") {
      whereClause.tags = {
        some: {
          tag: {
            slug: tagSlug,
          },
        },
      };
    }

    const posts = await prisma.post.findMany({
      where: whereClause,
      include: {
        tags: { include: { tag: true } },
      },
      orderBy: { publishedAt: "desc" },
    });

    if (posts.length > 0) {
      return posts.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        content: p.content,
        coverImage: p.coverImage || FALLBACK_POSTS[0].coverImage,
        authorName: p.authorName,
        authorRole: p.authorRole,
        publishedAt: p.publishedAt ? p.publishedAt.toISOString() : new Date().toISOString(),
        tags: p.tags.map((t) => t.tag.name),
        metaTitle: p.metaTitle,
        metaDescription: p.metaDescription,
        readingTime: `${Math.max(2, Math.round(p.content.split(/\s+/).length / 200))} min read`,
      }));
    }
  } catch {}

  if (tagSlug && tagSlug !== "all") {
    return FALLBACK_POSTS.filter((p) =>
      p.tags.some((t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-") === tagSlug)
    );
  }
  return FALLBACK_POSTS;
}

export async function getFeaturedPosts() {
  const posts = await getAllPosts();
  return posts.slice(0, 3);
}

export async function getPostBySlug(slug: string) {
  try {
    const p = await prisma.post.findUnique({
      where: { slug },
      include: {
        tags: { include: { tag: true } },
      },
    });

    if (p) {
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        content: p.content,
        coverImage: p.coverImage || FALLBACK_POSTS[0].coverImage,
        authorName: p.authorName,
        authorRole: p.authorRole,
        publishedAt: p.publishedAt ? p.publishedAt.toISOString() : new Date().toISOString(),
        tags: p.tags.map((t) => t.tag.name),
        metaTitle: p.metaTitle,
        metaDescription: p.metaDescription,
        readingTime: `${Math.max(2, Math.round(p.content.split(/\s+/).length / 200))} min read`,
      };
    }
  } catch {}

  return FALLBACK_POSTS.find((p) => p.slug === slug) || null;
}

export async function getAllTags() {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: "asc" },
    });
    if (tags.length > 0) return tags;
  } catch {}

  return [
    { id: "tag-1", name: "Design Systems", slug: "design-systems" },
    { id: "tag-2", name: "Next.js", slug: "nextjs" },
    { id: "tag-3", name: "Editorial Print", slug: "editorial-print" },
    { id: "tag-4", name: "Typography", slug: "typography" },
    { id: "tag-5", name: "Architecture", slug: "architecture" },
  ];
}

// ─── HOMEPAGE STATISTICS DATA FUNCTIONS ──────────────────────────

export interface StatisticItemDTO {
  id: string;
  value: number;
  prefix: string | null;
  suffix: string | null;
  label: string;
  displayOrder: number;
  isActive: boolean;
}

export interface PublicStatisticsResult {
  statistics: StatisticItemDTO[];
  error: boolean;
}

export async function getPublicStatistics(): Promise<PublicStatisticsResult> {
  try {
    const stats = await prisma.statistic.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });

    return {
      statistics: stats.map((s) => ({
        id: s.id,
        value: s.value,
        prefix: s.prefix,
        suffix: s.suffix,
        label: s.label,
        displayOrder: s.displayOrder,
        isActive: s.isActive,
      })),
      error: false,
    };
  } catch (err) {
    console.error("Failed to load homepage statistics from PostgreSQL:", err);
    return {
      statistics: [],
      error: true,
    };
  }
}

// ─── PUBLIC SITE SETTINGS DATA FUNCTION ───────────────────────────

export interface PublicSiteSettings {
  name: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  whatsapp: string;
  whatsappUrl: string;
  hours: string;
  city: string;
  address: string;
  socials: {
    instagram: string;
    linkedin: string;
    twitter: string;
    github: string;
    behance: string;
  };
}

function buildWhatsappUrl(rawWhatsapp: string): string {
  const trimmed = rawWhatsapp.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/[^0-9]/g, "");
  if (!digits) return SITE_CONFIG.contact.whatsappUrl;
  return `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hi ${SITE_CONFIG.name}, I would like to discuss a project.`
  )}`;
}

export async function getPublicSiteSettings(): Promise<PublicSiteSettings> {
  const defaults: PublicSiteSettings = {
    name: SITE_CONFIG.name,
    tagline: SITE_CONFIG.tagline,
    description: SITE_CONFIG.description,
    email: SITE_CONFIG.contact.email,
    phone: SITE_CONFIG.contact.phone,
    whatsapp: SITE_CONFIG.contact.whatsapp,
    whatsappUrl: SITE_CONFIG.contact.whatsappUrl,
    hours: SITE_CONFIG.contact.hours,
    city: "",
    address: "",
    socials: {
      instagram: SITE_CONFIG.socials.instagram,
      linkedin: SITE_CONFIG.socials.linkedin,
      twitter: SITE_CONFIG.socials.twitter,
      github: SITE_CONFIG.socials.github,
      behance: SITE_CONFIG.socials.behance,
    },
  };

  try {
    const rows = await prisma.siteSetting.findMany();
    if (rows.length === 0) return defaults;

    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }

    const pick = (...keys: string[]) => {
      for (const k of keys) {
        const val = map[k]?.trim();
        if (val) return val;
      }
      return "";
    };

    const whatsappValue =
      pick("contact_whatsapp", "agency_whatsapp") || defaults.whatsapp;

    return {
      name: pick("agency_name") || defaults.name,
      tagline: pick("agency_tagline") || defaults.tagline,
      description: pick("agency_description") || defaults.description,
      email: pick("contact_email", "agency_email") || defaults.email,
      phone: pick("contact_phone", "agency_phone") || defaults.phone,
      whatsapp: whatsappValue,
      whatsappUrl: buildWhatsappUrl(whatsappValue),
      hours: pick("contact_hours") || defaults.hours,
      city: pick("location_city", "studio_city") || defaults.city,
      address: pick("location_address", "studio_address") || defaults.address,
      socials: {
        instagram: map.social_instagram !== undefined ? map.social_instagram.trim() : defaults.socials.instagram,
        linkedin: map.social_linkedin !== undefined ? map.social_linkedin.trim() : defaults.socials.linkedin,
        twitter: map.social_twitter !== undefined ? map.social_twitter.trim() : defaults.socials.twitter,
        github: map.social_github !== undefined ? map.social_github.trim() : defaults.socials.github,
        behance: map.social_behance !== undefined ? map.social_behance.trim() : defaults.socials.behance,
      },
    };
  } catch (err) {
    console.error("Failed to load public site settings from PostgreSQL:", err);
    return defaults;
  }
}
