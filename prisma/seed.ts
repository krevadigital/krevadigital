import { PrismaClient, ContentStatus, HireRole, Category, Tag } from "@prisma/client";
import { seedInitialSuperAdmin } from "./seed-admin-helper";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding Kreva Digital production database...");

  // Clear existing records in safe reverse order
  await prisma.activityLog.deleteMany();
  await prisma.enquiryNote.deleteMany();
  await prisma.enquiry.deleteMany();
  await prisma.projectImage.deleteMany();
  await prisma.projectService.deleteMany();
  await prisma.projectCategory.deleteMany();
  await prisma.postTag.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.post.deleteMany();
  await prisma.project.deleteMany();
  await prisma.category.deleteMany();
  await prisma.service.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.client.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.siteSetting.deleteMany();
  await prisma.statistic.deleteMany();

  const superAdminResult = await seedInitialSuperAdmin(prisma, { requireEnv: false });
  if (superAdminResult.created) {
    console.log(`✓ Seeded initial SUPER_ADMIN (${superAdminResult.email}).`);
  } else {
    console.log(`ℹ️  Super Admin seed skipped: ${superAdminResult.skippedReason}`);
  }

  // ─── 1. CATEGORIES ─────────────────────────────────────────────
  const categoriesData = [
    {
      name: "Branding",
      slug: "branding",
      description: "Holistic brand architecture, visual design systems, and identity standards.",
      metaTitle: "Branding & Identity Design Services | Kreva Digital",
      metaDescription: "Distinctive brand identities and design systems crafted for market-leading enterprises.",
      sortOrder: 1,
    },
    {
      name: "Logo Design",
      slug: "logo-design",
      description: "Iconic marks, bespoke logotypes, and responsive emblem hierarchies.",
      metaTitle: "Bespoke Logo Design & Mark Engineering | Kreva Digital",
      metaDescription: "Timeless logotypes and visual marks engineered through formal geometric rigor.",
      sortOrder: 2,
    },
    {
      name: "Catalog Design",
      slug: "catalog-design",
      description: "Editorial publications, tactile print folios, and digital seasonal collections.",
      metaTitle: "Luxury Catalog Design & Print Direction | Kreva Digital",
      metaDescription: "High-finish catalog layouts and editorial publications engineered for tactile conversion.",
      sortOrder: 3,
    },
    {
      name: "Brochure Design",
      slug: "brochure-design",
      description: "Corporate marketing collateral, investment decks, and architectural folios.",
      metaTitle: "Editorial Brochure Design & Literature | Kreva Digital",
      metaDescription: "Compelling marketing literature and corporate brochures with tactile papercraft.",
      sortOrder: 4,
    },
    {
      name: "Custom Software",
      slug: "custom-software",
      description: "Enterprise web platforms, cloud architecture, and mission-critical systems.",
      metaTitle: "Custom Software Development & Cloud Platforms | Kreva Digital",
      metaDescription: "Bespoke digital systems and cloud architecture built with precision engineering.",
      sortOrder: 5,
    },
    {
      name: "Website Development",
      slug: "website-development",
      description: "High-performance Next.js web applications and interactive digital flagships.",
      metaTitle: "Bespoke Website Development & Digital Flagships | Kreva Digital",
      metaDescription: "Ultra-fast Next.js digital flagships optimized for technical SEO and high conversion.",
      sortOrder: 6,
    },
  ];

  const createdCategories: Record<string, Category> = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.create({ data: cat });
    createdCategories[cat.slug] = record;
  }
  console.log(`✓ Seeded ${categoriesData.length} categories.`);

  // ─── 2. SERVICES ───────────────────────────────────────────────
  const servicesData = [
    {
      title: "Branding and Brand Identity",
      slug: "branding-brand-identity",
      shortDescription:
        "Comprehensive brand positioning, visual language, typographic hierarchies, design systems, and holistic brand guidelines built to endure.",
      description:
        "We craft enduring brand identities rooted in strategic clarity. From founding narratives and tone-of-voice to design tokens and exhaustive brand governance manuals, our work ensures your visual presence commands immediate authority.",
      deliverables: [
        "Brand positioning & narrative framework",
        "Primary & secondary logotypes",
        "Typographic system & font licensing guidance",
        "Color palette & tactile material specifications",
        "Comprehensive 80+ page Brand Guidelines Portal",
        "Physical stationery & digital collateral templates",
      ],
      faqs: [
        {
          question: "How long does a brand identity project take?",
          answer:
            "A comprehensive identity typically spans 6 to 10 weeks, encompassing research, conceptual exploration, system design, and brand guideline delivery.",
        },
        {
          question: "What files and formats do we receive at delivery?",
          answer:
            "You receive all vector masters (SVG, EPS, AI), high-resolution web formats (PNG, WebP, AVIF), color profiles (Pantone, CMYK, RGB, HEX), and a digital Figma design system.",
        },
      ],
      icon: "Palette",
      hireRole: HireRole.DESIGNER,
      sortOrder: 1,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Brand Identity Design Services | Kreva Digital",
      metaDescription:
        "Enduring brand positioning and design systems for ambitious founders and enterprises. Explore our branding deliverables and process.",
    },
    {
      title: "Logo Design",
      slug: "logo-design",
      shortDescription:
        "Distinctive marks, bespoke wordmarks, and responsive symbol systems crafted through rigorous research and formal geometry.",
      description:
        "A mark must convey instant credibility while scaling seamlessly across watch dials, architectural signage, and smartphone viewports. We engineer marks with optical refinement and mathematical balance.",
      deliverables: [
        "Original bespoke monogram / wordmark",
        "Responsive symbol hierarchy (Favicon, app icon, social, signage)",
        "Lockup permutations (horizontal, stacked, standalone)",
        "Trademark-ready vector masters",
        "Clearance & exclusion zone documentation",
      ],
      faqs: [
        {
          question: "Do you perform trademark risk analysis?",
          answer:
            "We conduct preliminary visual searches across national and international trademark databases to ensure distinctiveness before final handoff.",
        },
      ],
      icon: "Sparkles",
      hireRole: HireRole.DESIGNER,
      sortOrder: 2,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Bespoke Logo Design & Mark Engineering | Kreva Digital",
      metaDescription:
        "Timeless marks and wordmarks designed with geometric rigor and optical refinement.",
    },
    {
      title: "Catalog Design",
      slug: "catalog-design",
      shortDescription:
        "Tactile editorial publications and high-conversion digital catalogs blending grid discipline with premium paper finishes.",
      description:
        "Whether creating a collector's hardcover product catalog or a lightweight seasonal lookbook, we bring Swiss grid discipline, exquisite typography, and tactile finishing specifications to every page.",
      deliverables: [
        "Editorial grid system & layout typography",
        "High-finish print specifications (GSM, bindery, foil stamping)",
        "Pre-press print file generation & color-proofing",
        "Interactive digital PDF & flipbook editions",
      ],
      faqs: [
        {
          question: "Do you coordinate with commercial printers?",
          answer:
            "Yes, we oversee the pre-press process, conduct press checks, and collaborate directly with your chosen print house or our trusted European partners.",
        },
      ],
      icon: "BookOpen",
      hireRole: HireRole.DESIGNER,
      sortOrder: 3,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Luxury Catalog & Editorial Design | Kreva Digital",
      metaDescription:
        "Editorial catalogs and print folios designed with Swiss grid discipline and luxury tactile finishes.",
    },
    {
      title: "Brochure Design",
      slug: "brochure-design",
      shortDescription:
        "Compelling marketing literature, corporate overviews, and product folios designed with considered typographic weight and storytelling.",
      description:
        "In a digital world, physical collateral leaves a permanent tactile impression. We design brochures that communicate value with weight, restraint, and intentional rhythm.",
      deliverables: [
        "Gatefold, bi-fold, and multi-signature brochure architectures",
        "Custom infographic & diagrammatic illustrations",
        "Copyediting & editorial content structuring",
        "Print-ready CMYK PDF assets with crop & bleed",
      ],
      faqs: [
        {
          question: "Can you assist with copywriting for the brochure?",
          answer:
            "Yes, our editorial team can structure your copy, refine messaging hierarchy, and write succinct narrative headers.",
        },
      ],
      icon: "FileText",
      hireRole: HireRole.DESIGNER,
      sortOrder: 4,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Corporate Brochure & Marketing Literature Design | Kreva Digital",
      metaDescription:
        "High-finish brochures and investor marketing folios engineered for tangible influence.",
    },
    {
      title: "Custom Software Development",
      slug: "custom-software-development",
      shortDescription:
        "Scalable cloud architecture, enterprise workflow automation, and custom web applications engineered with precision and speed.",
      description:
        "We build bespoke software platforms that solve non-standard business challenges. From distributed database models to internal workflow tools, we deliver fault-tolerant code with comprehensive test coverage.",
      deliverables: [
        "Modern Next.js / TypeScript / Node.js architecture",
        "PostgreSQL database modeling & Prisma ORM integration",
        "Role-based access control (RBAC) & OAuth security",
        "REST & GraphQL API design with automated documentation",
        "Automated CI/CD pipelines & Docker containerization",
      ],
      faqs: [
        {
          question: "How do you ensure data security in custom builds?",
          answer:
            "We implement strict server-side validation with Zod, encrypted data-at-rest, secure headers, CSRF protection, and zero-trust authorization layers.",
        },
      ],
      icon: "Code2",
      hireRole: HireRole.DEVELOPER,
      sortOrder: 5,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Custom Software Development & Cloud Engineering | Kreva Digital",
      metaDescription:
        "Full-stack custom software engineering, scalable cloud architecture, and secure enterprise applications.",
    },
    {
      title: "Website Development",
      slug: "website-development",
      shortDescription:
        "High-performance Next.js web applications, headless commerce, and interactive digital flagships optimized for search and conversion.",
      description:
        "We engineer web experiences that perform exceptionally on Google Lighthouse and convert visitors into long-term clients. Fast, responsive, accessible, and structured for maximum organic search dominance.",
      deliverables: [
        "Next.js App Router with Server Components & ISR",
        "Sub-2-second Largest Contentful Paint (LCP) benchmarks",
        "Full Technical SEO: JSON-LD schemas, dynamic sitemaps, OpenGraph",
        "Headless CMS integration for frictionless content updates",
        "Responsive, WCAG AA accessible interactive UI",
      ],
      faqs: [
        {
          question: "What is your typical website development timeline?",
          answer:
            "Production agency websites and digital flagships typically require 6 to 12 weeks from wireframing to production deployment.",
        },
      ],
      icon: "Layers",
      hireRole: HireRole.DEVELOPER,
      sortOrder: 6,
      status: ContentStatus.PUBLISHED,
      metaTitle: "High-Performance Website Development | Kreva Digital",
      metaDescription:
        "Editorial Next.js web applications with 95+ Core Web Vitals and deep technical SEO architecture.",
    },
  ];

  for (const srv of servicesData) {
    await prisma.service.create({ data: srv });
  }
  console.log(`✓ Seeded ${servicesData.length} services.`);

  // ─── 3. PROJECTS ───────────────────────────────────────────────
  const projectsData = [
    {
      title: "Aura Haute Joaillerie",
      slug: "aura-haute-joaillerie",
      clientName: "Aura Privé Ltd",
      year: "2024",
      shortDescription:
        "Complete brand repositioning, bespoke wordmark, and digital flagship for a Mayfair fine jewelry house.",
      description:
        "Aura required a digital and tactile transformation to align with ultra-high-net-worth collectors across Europe and the Middle East.",
      challenge:
        "The previous identity was fragmented across physical boutiques and digital touchpoints, lacking the quiet luxury required to command £50k+ private commissions.",
      solution:
        "We developed a bespoke geometric serif wordmark, tactile packaging with uncoated cotton stock, and a headless Next.js digital showroom featuring private VIP client galleries.",
      result:
        "140% increase in private viewing requests within 90 days of launch; 3.2x increase in digital commission inquiries.",
      servicesProvided: ["Branding", "Logo Design", "Website Development"],
      projectUrl: "https://example.com/aura",
      featured: true,
      sortOrder: 1,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Aura Haute Joaillerie Brand & Digital Flagship | Kreva Digital",
      metaDescription:
        "Case study: Complete brand repositioning and Next.js digital flagship for a luxury Mayfair jewelry house.",
      categories: ["branding", "logo-design", "website-development"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80",
          alt: "Aura fine jewelry showcase and bespoke gold typography packaging",
          sortOrder: 1,
          isCover: true,
        },
        {
          url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&q=80",
          alt: "Bespoke wordmark embossed on warm off-white cotton stock",
          sortOrder: 2,
          isCover: false,
        },
        {
          url: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=80",
          alt: "Digital flagship responsive showroom layout on desktop and mobile",
          sortOrder: 3,
          isCover: false,
        },
      ],
    },
    {
      title: "Krom Enterprise Workflow Engine",
      slug: "krom-enterprise-workflow",
      clientName: "Krom Logistics Inc",
      year: "2024",
      shortDescription:
        "High-throughput freight dispatch and cloud workflow management software for international logistics operators.",
      description:
        "Krom processes tens of thousands of container manifests daily across 14 ports. We replaced their legacy monolithic ERP with a modern distributed web application.",
      challenge:
        "Operators suffered from 4-second latency per freight lookup and high human error rates due to dense, unformatted legacy screens.",
      solution:
        "We engineered an event-driven system with optimistic UI updates, sub-100ms search indexing, and real-time WebSocket vehicle telematics.",
      result:
        "Lookup times dropped from 4.2s to 85ms; operator efficiency improved by 38% with zero downtime during migration.",
      servicesProvided: ["Custom Software", "Website Development"],
      projectUrl: "https://example.com/krom",
      featured: true,
      sortOrder: 2,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Krom Enterprise Workflow Engine Case Study | Kreva Digital",
      metaDescription:
        "High-throughput freight dispatch and cloud workflow management software engineered for international logistics.",
      categories: ["custom-software", "website-development"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=80",
          alt: "Krom enterprise dashboard showing container telematics and dispatch queue",
          sortOrder: 1,
          isCover: true,
        },
        {
          url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
          alt: "Real-time analytics and freight route optimization interface",
          sortOrder: 2,
          isCover: false,
        },
      ],
    },
    {
      title: "Vellum & Arch Editorial Monograph",
      slug: "vellum-arch-editorial-monograph",
      clientName: "Vellum Architecture Press",
      year: "2023",
      shortDescription:
        "Collector's edition hardcover architectural monograph and companion exhibition catalog.",
      description:
        "A 320-page hardcover publication documenting brutalist and modern residential structures across the Swiss Alps.",
      challenge:
        "Balancing high-density architectural blueprints with immersive photographic spreads across multiple paper stocks without ink bleed.",
      solution:
        "We created a custom 12-column grid system, paired raw linen cloth binding with blind debossing, and supervised double-strike black print runs in Milan.",
      result:
        "Initial print run of 2,500 copies sold out within 45 days; recipient of the 2024 European Design Award in Editorial Print.",
      servicesProvided: ["Catalog Design", "Brochure Design"],
      projectUrl: "https://example.com/vellum",
      featured: true,
      sortOrder: 3,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Vellum & Arch Architectural Monograph | Kreva Digital",
      metaDescription:
        "Award-winning collector's edition architectural monograph featuring raw linen binding and Swiss grid discipline.",
      categories: ["catalog-design", "brochure-design"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1600&q=80",
          alt: "Hardcover linen architectural book open to a full-bleed mountain photographic spread",
          sortOrder: 1,
          isCover: true,
        },
        {
          url: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1200&q=80",
          alt: "Detailed typographic specimen and blueprint grid inside the catalog",
          sortOrder: 2,
          isCover: false,
        },
      ],
    },
    {
      title: "Strata Institutional FinTech",
      slug: "strata-institutional-fintech",
      clientName: "Strata Global Markets",
      year: "2024",
      shortDescription:
        "Comprehensive brand identity and real-time liquidity management terminal for institutional treasury desks.",
      description:
        "Strata connects tier-one banks with algorithmic liquidity pools. They required an institutional identity that inspired absolute security.",
      challenge:
        "The brand needed to appeal to traditional risk committees while signaling cutting-edge low-latency computational capabilities.",
      solution:
        "A restrained monochrome visual system, architectural typography, and a dark-mode Next.js execution interface with sub-millisecond data feeds.",
      result:
        "Supported $1.4B in monthly settlement volume within six months of launch.",
      servicesProvided: ["Branding", "Custom Software", "Logo Design"],
      projectUrl: "https://example.com/strata",
      featured: true,
      sortOrder: 4,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Strata Institutional FinTech Platform | Kreva Digital",
      metaDescription:
        "Identity system and real-time liquidity terminal engineered for tier-one institutional treasury desks.",
      categories: ["branding", "custom-software", "logo-design"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=80",
          alt: "Strata institutional brand typography and dark architectural aesthetic",
          sortOrder: 1,
          isCover: true,
        },
      ],
    },
    {
      title: "Monolith Furniture Folio",
      slug: "monolith-furniture-folio",
      clientName: "Monolith Craft Studio",
      year: "2023",
      shortDescription:
        "Tactile trade catalog and materials guide for bespoke solid oak and basalt interior furnishings.",
      description:
        "Monolith manufactures hand-hewn architectural furniture. We designed a physical catalog distributed exclusively to interior design practices globally.",
      challenge:
        "The catalog had to replicate the tactile honesty of raw materials without resorting to gimmicks.",
      solution:
        "We used unbleached French paper, die-cut material swatch inserts, and minimal serif typography that let the craftsmanship breathe.",
      result:
        "Trade partner acquisition rose by 62% year-over-year following the international release.",
      servicesProvided: ["Catalog Design", "Brochure Design"],
      projectUrl: "https://example.com/monolith",
      featured: true,
      sortOrder: 5,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Monolith Furniture Folio & Materials Guide | Kreva Digital",
      metaDescription:
        "Tactile trade publication and materials guide for bespoke architectural furniture and interiors.",
      categories: ["catalog-design", "brochure-design"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1600&q=80",
          alt: "Sculptural wooden chair displayed with minimal editorial lighting",
          sortOrder: 1,
          isCover: true,
        },
      ],
    },
    {
      title: "Solace Health & Longevity",
      slug: "solace-health-longevity",
      clientName: "Solace Clinics",
      year: "2024",
      shortDescription:
        "Digital patient portal, brand identity, and diagnostic interface for a private preventive medicine clinic.",
      description:
        "Solace provides genomic screening and personalized longevity protocols for executive patients.",
      challenge:
        "Transforming complex biomarker diagnostic data into calm, comprehensible visual journeys without alarming patients.",
      solution:
        "A peaceful, warm-toned brand palette paired with an intuitive React/Next.js dashboard with interactive biomarker graphs.",
      result:
        "97% portal adoption rate among patients; patient query volume reduced by 44% due to clear data visualization.",
      servicesProvided: ["Branding", "Website Development", "Custom Software"],
      projectUrl: "https://example.com/solace",
      featured: true,
      sortOrder: 6,
      status: ContentStatus.PUBLISHED,
      metaTitle: "Solace Health & Longevity Portal | Kreva Digital",
      metaDescription:
        "Brand identity and diagnostic patient portal engineered for private preventive medicine clinics.",
      categories: ["branding", "website-development", "custom-software"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1600&q=80",
          alt: "Solace clinical diagnostic interface and serene brand touchpoints",
          sortOrder: 1,
          isCover: true,
        },
      ],
    },
  ];

  const seededServices = await prisma.service.findMany();

  for (const proj of projectsData) {
    const { categories, images, ...rest } = proj;
    const createdProject = await prisma.project.create({
      data: {
        ...rest,
        images: {
          create: images,
        },
      },
    });

    // Link categories
    for (const catSlug of categories) {
      const cat = createdCategories[catSlug];
      if (cat) {
        await prisma.projectCategory.create({
          data: {
            projectId: createdProject.id,
            categoryId: cat.id,
          },
        });
      }
    }

    // Link relational ProjectService rows from servicesProvided / category slugs
    const matchedServiceIds = new Set<string>();
    for (const srv of seededServices) {
      const srvTitleLower = srv.title.toLowerCase();
      const srvSlugLower = srv.slug.toLowerCase();
      const matchesString = proj.servicesProvided.some((item) => {
        const lower = item.toLowerCase();
        return (
          lower === srvTitleLower ||
          lower === srvSlugLower ||
          srvTitleLower.includes(lower) ||
          lower.includes(srvTitleLower.split(" ")[0])
        );
      });
      const matchesCat = categories.some(
        (catSlug) => srvSlugLower === catSlug || srvSlugLower.includes(catSlug)
      );
      if (matchesString || matchesCat) {
        matchedServiceIds.add(srv.id);
      }
    }

    for (const serviceId of matchedServiceIds) {
      await prisma.projectService.create({
        data: {
          projectId: createdProject.id,
          serviceId,
        },
      });
    }
  }
  console.log(`✓ Seeded ${projectsData.length} projects with galleries, categories, and service links.`);

  // ─── 4. TESTIMONIALS ───────────────────────────────────────────
  const testimonialsData = [
    {
      clientName: "Elena Vance",
      clientRole: "Chief Brand Officer",
      company: "Aura Haute Joaillerie",
      quote:
        "Kreva Digital did what three global branding agencies failed to achieve: they listened to the nuances of our private client base and built a digital and visual system that feels truly bespoke.",
      rating: 5,
      featured: true,
      status: ContentStatus.PUBLISHED,
      sortOrder: 1,
    },
    {
      clientName: "Marcus Sterling",
      clientRole: "Co-Founder & CTO",
      company: "Krom Logistics",
      quote:
        "Their engineering discipline matches their design caliber. They rebuilt our core freight dispatch platform with Next.js and Postgres with zero downtime, cutting dispatch latency from seconds to milliseconds.",
      rating: 5,
      featured: true,
      status: ContentStatus.PUBLISHED,
      sortOrder: 2,
    },
    {
      clientName: "Dr. Alistair Finch",
      clientRole: "Managing Director",
      company: "Solace Longevity Institute",
      quote:
        "The rare studio that understands both medical precision and emotional restraint. Our executive patients praise the clarity of our diagnostic portal daily.",
      rating: 5,
      featured: true,
      status: ContentStatus.PUBLISHED,
      sortOrder: 3,
    },
  ];

  for (const t of testimonialsData) {
    await prisma.testimonial.create({ data: t });
  }
  console.log(`✓ Seeded ${testimonialsData.length} testimonials.`);

  // ─── 4b. CLIENTS ───────────────────────────────────────────────
  const clientsData = [
    {
      name: "Aura Haute Joaillerie",
      logoUrl: "/brand/clients/aura.svg",
      logoAlt: "Aura Haute Joaillerie logo",
      location: "Mayfair, London",
      websiteUrl: "https://example.com/aura",
      status: ContentStatus.PUBLISHED,
      sortOrder: 1,
    },
    {
      name: "Krom International Logistics",
      logoUrl: "/brand/clients/krom.svg",
      logoAlt: "Krom International Logistics logo",
      location: "Rotterdam & Zurich",
      websiteUrl: "https://example.com/krom",
      status: ContentStatus.PUBLISHED,
      sortOrder: 2,
    },
    {
      name: "Vellum Architecture Press",
      logoUrl: "/brand/clients/vellum.svg",
      logoAlt: "Vellum Architecture Press logo",
      location: "Milan & Basel",
      websiteUrl: "https://example.com/vellum",
      status: ContentStatus.PUBLISHED,
      sortOrder: 3,
    },
    {
      name: "Strata Global Markets",
      logoUrl: "/brand/clients/strata.svg",
      logoAlt: "Strata Global Markets logo",
      location: "London & New York",
      websiteUrl: "https://example.com/strata",
      status: ContentStatus.PUBLISHED,
      sortOrder: 4,
    },
    {
      name: "Monolith Solid Furnishings",
      logoUrl: "/brand/clients/monolith.svg",
      logoAlt: "Monolith Solid Furnishings logo",
      location: "Copenhagen",
      websiteUrl: "https://example.com/monolith",
      status: ContentStatus.PUBLISHED,
      sortOrder: 5,
    },
    {
      name: "Solace Longevity Institute",
      logoUrl: "/brand/clients/solace.svg",
      logoAlt: "Solace Longevity Institute logo",
      location: "Geneva",
      websiteUrl: "https://example.com/solace",
      status: ContentStatus.PUBLISHED,
      sortOrder: 6,
    },
  ];
  for (const client of clientsData) {
    await prisma.client.create({ data: client });
  }
  console.log(`✓ Seeded ${clientsData.length} clients.`);

  // ─── 5. BLOG / INSIGHTS ────────────────────────────────────────
  const tagsData = ["Design Systems", "Next.js", "Editorial Print", "Typography", "Architecture"];
  const createdTags: Record<string, Tag> = {};
  for (const tagName of tagsData) {
    const tagSlug = tagName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const t = await prisma.tag.create({
      data: { name: tagName, slug: tagSlug },
    });
    createdTags[tagName] = t;
  }

  const postsData = [
    {
      title: "Why We Build Editorial Web Systems on Next.js App Router",
      slug: "why-we-build-editorial-web-systems-on-nextjs",
      excerpt:
        "A practical breakdown of how React Server Components, ISR, and precision font subsets unlock sub-second load times without compromising artistic direction.",
      content:
        "<p>Modern agency websites often sacrifice performance for visual spectacle. Heavy client-side JavaScript bundles, unoptimized webfonts, and generic animation libraries degrade Core Web Vitals and damage organic search visibility.</p><p>By leveraging Next.js Server Components, we eliminate hydration overhead for pure editorial content. The browser downloads minimal JavaScript, rendering crisp typography and semantic HTML instantly.</p>",
      authorName: "Alexander Vance",
      authorRole: "Technical Director",
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date("2024-10-15"),
      sortOrder: 1,
      metaTitle: "Why We Build Editorial Web Systems on Next.js | Kreva Digital",
      metaDescription:
        "How Next.js Server Components and technical SEO unlock sub-second load times without sacrificing luxury aesthetic standards.",
      tags: ["Next.js", "Architecture"],
    },
    {
      title: "The Return of the Physical Monograph in a Digital-First World",
      slug: "the-return-of-the-physical-monograph",
      excerpt:
        "When every digital touchpoint feels ephemeral, the physical catalog becomes the ultimate signal of permanence and institutional confidence.",
      content:
        "<p>As generative tools flood digital screens with infinite, ephemeral pixels, high-net-worth clients crave tangible proof of consideration. A 300gsm cold-pressed cotton paper stock cannot be fabricated in an instant prompt.</p><p>We examine why leading architecture and luxury houses are commissioning hardbound folios with greater investment than ever before.</p>",
      authorName: "Helena Rostova",
      authorRole: "Art Director",
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date("2024-11-02"),
      sortOrder: 2,
      metaTitle: "The Return of the Physical Monograph | Kreva Digital",
      metaDescription:
        "Why physical publications and luxury catalogs remain the ultimate symbol of brand permanence in a digital-first era.",
      tags: ["Editorial Print", "Typography"],
    },
    {
      title: "Micro-Interactions Without the Bloat: A Case for Intentional UI Motion",
      slug: "micro-interactions-without-the-bloat",
      excerpt:
        "Motion should clarify intent, not show off a physics engine. How we design 200ms transitions that feel tactile and instantaneous.",
      content:
        "<p>Subtle easing curves and micro-transforms ground a digital interface in physical intuition. When an underline animates across an editorial link in 220ms, it acknowledges user focus without disrupting reading rhythm.</p><p>We explore our studio guidelines for motion tokens and accessibility standards.</p>",
      authorName: "Alexander Vance",
      authorRole: "Technical Director",
      status: ContentStatus.PUBLISHED,
      publishedAt: new Date("2024-11-20"),
      sortOrder: 3,
      metaTitle: "Micro-Interactions Without the Bloat | Kreva Digital",
      metaDescription:
        "Designing tactile, high-performance UI transitions that respect user intent and technical performance budgets.",
      tags: ["Design Systems", "Typography"],
    },
  ];

  for (const post of postsData) {
    const { tags, ...rest } = post;
    const p = await prisma.post.create({ data: rest });
    for (const tagName of tags) {
      const tagRecord = createdTags[tagName];
      if (tagRecord) {
        await prisma.postTag.create({
          data: {
            postId: p.id,
            tagId: tagRecord.id,
          },
        });
      }
    }
  }
  console.log(`✓ Seeded ${postsData.length} blog insights with tag relations.`);

  // ─── 6. DEFAULT SITE SETTINGS ──────────────────────────────────
  const siteSettings = [
    { key: "agency_name", value: "Kreva Digital", group: "general", description: "Official studio name" },
    { key: "agency_tagline", value: "Design and technology crafted with intent.", group: "general", description: "Studio tagline" },
    { key: "agency_email", value: "hello@krevadigital.com", group: "contact", description: "Primary contact email" },
    { key: "agency_phone", value: "+44 (0) 20 7946 0912", group: "contact", description: "Office telephone" },
    { key: "agency_whatsapp", value: "+44 7946 091200", group: "contact", description: "WhatsApp direct inquiry line" },
    { key: "studio_city", value: "London", group: "location", description: "Studio home city" },
    { key: "studio_address", value: "24 Berkeley Square, Mayfair, London W1J 6HE", group: "location", description: "Physical studio address" },
  ];

  for (const s of siteSettings) {
    await prisma.siteSetting.create({ data: s });
  }
  console.log(`✓ Seeded ${siteSettings.length} site settings.`);

  // ─── 7. HOMEPAGE STATISTICS ────────────────────────────────────
  const defaultStatistics = [
    { value: 48, prefix: null, suffix: "+", label: "Projects delivered", displayOrder: 1, isActive: true },
    { value: 35, prefix: null, suffix: "+", label: "Happy clients", displayOrder: 2, isActive: true },
    { value: 6, prefix: null, suffix: "+", label: "Years of craft", displayOrder: 3, isActive: true },
    { value: 6, prefix: null, suffix: null, label: "Core services", displayOrder: 4, isActive: true },
  ];

  for (const stat of defaultStatistics) {
    await prisma.statistic.create({ data: stat });
  }
  console.log(`✓ Seeded ${defaultStatistics.length} homepage statistics.`);

  console.log("✅ Kreva Digital database seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
