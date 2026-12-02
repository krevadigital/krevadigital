import { ContentStatus, HireRole } from "@prisma/client";

export const FALLBACK_SERVICES = [
  {
    id: "srv-1",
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
      {
        question: "Do you design physical collateral as well?",
        answer:
          "Yes. We design and oversee production for business cards, bespoke stationery, packaging, spatial signage, and uniform standards.",
      },
    ],
    icon: "Palette",
    imageUrl: null as string | null,
    hireRole: HireRole.DESIGNER,
    hireLabel: null as string | null,
    sortOrder: 1,
    status: ContentStatus.PUBLISHED,
    metaTitle: "Brand Identity Design Services | Kreva Digital",
    metaDescription:
      "Enduring brand positioning and design systems for ambitious founders and enterprises. Explore our branding deliverables and process.",
  },
  {
    id: "srv-2",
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
      {
        question: "How many initial logo concepts do you present?",
        answer:
          "We present 3 to 4 thoroughly resolved, distinct conceptual directions, each contextualized in realistic physical and digital mockups.",
      },
    ],
    icon: "Sparkles",
    imageUrl: null as string | null,
    hireRole: HireRole.DESIGNER,
    hireLabel: null as string | null,
    sortOrder: 2,
    status: ContentStatus.PUBLISHED,
    metaTitle: "Bespoke Logo Design & Mark Engineering | Kreva Digital",
    metaDescription:
      "Timeless marks and wordmarks designed with geometric rigor and optical refinement.",
  },
  {
    id: "srv-3",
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
    imageUrl: null as string | null,
    hireRole: HireRole.DESIGNER,
    hireLabel: null as string | null,
    sortOrder: 3,
    status: ContentStatus.PUBLISHED,
    metaTitle: "Luxury Catalog & Editorial Design | Kreva Digital",
    metaDescription:
      "Editorial catalogs and print folios designed with Swiss grid discipline and luxury tactile finishes.",
  },
  {
    id: "srv-4",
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
    imageUrl: null as string | null,
    hireRole: HireRole.DESIGNER,
    hireLabel: null as string | null,
    sortOrder: 4,
    status: ContentStatus.PUBLISHED,
    metaTitle: "Corporate Brochure & Marketing Literature Design | Kreva Digital",
    metaDescription:
      "High-finish brochures and investor marketing folios engineered for tangible influence.",
  },
  {
    id: "srv-5",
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
    imageUrl: null as string | null,
    hireRole: HireRole.DEVELOPER,
    hireLabel: null as string | null,
    sortOrder: 5,
    status: ContentStatus.PUBLISHED,
    metaTitle: "Custom Software Development & Cloud Engineering | Kreva Digital",
    metaDescription:
      "Full-stack custom software engineering, scalable cloud architecture, and secure enterprise applications.",
  },
  {
    id: "srv-6",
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
    imageUrl: null as string | null,
    hireRole: HireRole.DEVELOPER,
    hireLabel: null as string | null,
    sortOrder: 6,
    status: ContentStatus.PUBLISHED,
    metaTitle: "High-Performance Website Development | Kreva Digital",
    metaDescription:
      "Editorial Next.js web applications with 95+ Core Web Vitals and deep technical SEO architecture.",
  },
];

export const FALLBACK_PROJECTS = [
  {
    id: "proj-1",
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
    coverImage:
      "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80",
    images: [
      {
        url: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80",
        alt: "Aura fine jewelry showcase and bespoke gold typography packaging",
      },
      {
        url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&q=80",
        alt: "Bespoke wordmark embossed on warm off-white cotton stock",
      },
      {
        url: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=80",
        alt: "Digital flagship responsive showroom layout on desktop and mobile",
      },
    ],
    categories: [
      { name: "Branding", slug: "branding" },
      { name: "Logo Design", slug: "logo-design" },
      { name: "Website Development", slug: "website-development" },
    ],
    services: [
      { id: "srv-1", title: "Branding and Brand Identity", slug: "branding-brand-identity" },
      { id: "srv-2", title: "Logo Design", slug: "logo-design" },
      { id: "srv-6", title: "Website Development", slug: "website-development" },
    ],
    metaTitle: "Aura Haute Joaillerie Brand & Digital Flagship | Kreva Digital",
    metaDescription: "Case study: Complete brand repositioning and Next.js digital flagship for a luxury Mayfair jewelry house.",
  },
  {
    id: "proj-2",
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
    coverImage:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=80",
    images: [
      {
        url: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1600&q=80",
        alt: "Krom enterprise dashboard showing container telematics and dispatch queue",
      },
      {
        url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
        alt: "Real-time analytics and freight route optimization interface",
      },
    ],
    categories: [
      { name: "Custom Software", slug: "custom-software" },
      { name: "Website Development", slug: "website-development" },
    ],
    services: [
      { id: "srv-5", title: "Custom Software Development", slug: "custom-software-development" },
      { id: "srv-6", title: "Website Development", slug: "website-development" },
    ],
    metaTitle: "Krom Enterprise Workflow Engine Case Study | Kreva Digital",
    metaDescription: "High-throughput freight dispatch and cloud workflow management software engineered for international logistics.",
  },
  {
    id: "proj-3",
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
    coverImage:
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1600&q=80",
    images: [
      {
        url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1600&q=80",
        alt: "Hardcover linen architectural book open to a full-bleed mountain photographic spread",
      },
      {
        url: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1200&q=80",
        alt: "Detailed typographic specimen and blueprint grid inside the catalog",
      },
    ],
    categories: [
      { name: "Catalog Design", slug: "catalog-design" },
      { name: "Brochure Design", slug: "brochure-design" },
    ],
    services: [
      { id: "srv-3", title: "Catalog Design", slug: "catalog-design" },
      { id: "srv-4", title: "Brochure Design", slug: "brochure-design" },
    ],
    metaTitle: "Vellum & Arch Architectural Monograph | Kreva Digital",
    metaDescription: "Award-winning collector's edition architectural monograph featuring raw linen binding and Swiss grid discipline.",
  },
  {
    id: "proj-4",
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
    coverImage:
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=80",
    images: [
      {
        url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=80",
        alt: "Strata institutional brand typography and dark architectural aesthetic",
      },
    ],
    categories: [
      { name: "Branding", slug: "branding" },
      { name: "Custom Software", slug: "custom-software" },
      { name: "Logo Design", slug: "logo-design" },
    ],
    services: [
      { id: "srv-1", title: "Branding and Brand Identity", slug: "branding-brand-identity" },
      { id: "srv-2", title: "Logo Design", slug: "logo-design" },
      { id: "srv-5", title: "Custom Software Development", slug: "custom-software-development" },
    ],
    metaTitle: "Strata Institutional FinTech Platform | Kreva Digital",
    metaDescription: "Identity system and real-time liquidity terminal engineered for tier-one institutional treasury desks.",
  },
  {
    id: "proj-5",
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
    coverImage:
      "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1600&q=80",
    images: [
      {
        url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1600&q=80",
        alt: "Sculptural wooden chair displayed with minimal editorial lighting",
      },
    ],
    categories: [
      { name: "Catalog Design", slug: "catalog-design" },
      { name: "Brochure Design", slug: "brochure-design" },
    ],
    services: [
      { id: "srv-3", title: "Catalog Design", slug: "catalog-design" },
      { id: "srv-4", title: "Brochure Design", slug: "brochure-design" },
    ],
    metaTitle: "Monolith Furniture Folio & Materials Guide | Kreva Digital",
    metaDescription: "Tactile trade publication and materials guide for bespoke architectural furniture and interiors.",
  },
  {
    id: "proj-6",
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
    coverImage:
      "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1600&q=80",
    images: [
      {
        url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1600&q=80",
        alt: "Solace clinical diagnostic interface and serene brand touchpoints",
      },
    ],
    categories: [
      { name: "Branding", slug: "branding" },
      { name: "Website Development", slug: "website-development" },
      { name: "Custom Software", slug: "custom-software" },
    ],
    services: [
      { id: "srv-1", title: "Branding and Brand Identity", slug: "branding-brand-identity" },
      { id: "srv-5", title: "Custom Software Development", slug: "custom-software-development" },
      { id: "srv-6", title: "Website Development", slug: "website-development" },
    ],
    metaTitle: "Solace Health & Longevity Portal | Kreva Digital",
    metaDescription: "Brand identity and diagnostic patient portal engineered for private preventive medicine clinics.",
  },
];

export const FALLBACK_TESTIMONIALS = [
  {
    id: "test-1",
    clientName: "Elena Vance",
    clientRole: "Chief Brand Officer",
    company: "Aura Haute Joaillerie",
    clientPhoto: null as string | null,
    photoAlt: null as string | null,
    quote:
      "Kreva Digital did what three global branding agencies failed to achieve: they listened to the nuances of our private client base and built a digital and visual system that feels truly bespoke.",
    rating: 5,
    featured: true,
    status: ContentStatus.PUBLISHED,
    sortOrder: 1,
  },
  {
    id: "test-2",
    clientName: "Marcus Sterling",
    clientRole: "Co-Founder & CTO",
    company: "Krom Logistics",
    clientPhoto: null as string | null,
    photoAlt: null as string | null,
    quote:
      "Their engineering discipline matches their design caliber. They rebuilt our core freight dispatch platform with Next.js and Postgres with zero downtime, cutting dispatch latency from seconds to milliseconds.",
    rating: 5,
    featured: true,
    status: ContentStatus.PUBLISHED,
    sortOrder: 2,
  },
  {
    id: "test-3",
    clientName: "Dr. Alistair Finch",
    clientRole: "Managing Director",
    company: "Solace Longevity Institute",
    clientPhoto: null as string | null,
    photoAlt: null as string | null,
    quote:
      "The rare studio that understands both medical precision and emotional restraint. Our executive patients praise the clarity of our diagnostic portal daily.",
    rating: 5,
    featured: true,
    status: ContentStatus.PUBLISHED,
    sortOrder: 3,
  },
];

export const FALLBACK_POSTS = [
  {
    id: "post-1",
    title: "Why We Build Editorial Web Systems on Next.js App Router",
    slug: "why-we-build-editorial-web-systems-on-nextjs",
    excerpt:
      "A practical breakdown of how React Server Components, ISR, and precision font subsets unlock sub-second load times without compromising artistic direction.",
    content: `
      <p>Modern agency websites often sacrifice performance for visual spectacle. Heavy client-side JavaScript bundles, unoptimized webfonts, and generic animation libraries degrade Core Web Vitals and damage organic search visibility.</p>
      <h2>The Balance of Typography and Technical Velocity</h2>
      <p>By leveraging Next.js Server Components, we eliminate hydration overhead for pure editorial content. The browser downloads minimal JavaScript, rendering crisp typography and semantic HTML instantly. A site can be uncompromisingly beautiful while scoring 98+ on Google Lighthouse.</p>
      <p>Every millisecond saved correlates directly with organic search placement and commercial enquiry conversion rates.</p>
    `,
    coverImage:
      "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80",
    authorName: "Alexander Vance",
    authorRole: "Technical Director",
    publishedAt: "2024-10-15T00:00:00.000Z",
    tags: ["Next.js", "Architecture", "Design Systems"],
    readingTime: "4 min read",
    metaTitle: "Why We Build Editorial Web Systems on Next.js | Kreva Digital",
    metaDescription:
      "How Next.js Server Components and technical SEO unlock sub-second load times without sacrificing luxury aesthetic standards.",
  },
  {
    id: "post-2",
    title: "The Return of the Physical Monograph in a Digital-First World",
    slug: "the-return-of-the-physical-monograph",
    excerpt:
      "When every digital touchpoint feels ephemeral, the physical catalog becomes the ultimate signal of permanence and institutional confidence.",
    content: `
      <p>As generative tools flood digital screens with infinite, ephemeral pixels, high-net-worth clients crave tangible proof of consideration. A 300gsm cold-pressed cotton paper stock cannot be fabricated in an instant prompt.</p>
      <h2>The Weight of the Printed Page</h2>
      <p>We examine why leading architecture and luxury houses are commissioning hardbound folios with greater investment than ever before. When an investor or private client holds a 320-page hardcover volume with blind debossing and custom Swiss grid pacing, the brand's authority is physicalized.</p>
    `,
    coverImage:
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1200&q=80",
    authorName: "Helena Rostova",
    authorRole: "Art Director",
    publishedAt: "2024-11-02T00:00:00.000Z",
    tags: ["Editorial Print", "Typography"],
    readingTime: "5 min read",
    metaTitle: "The Return of the Physical Monograph | Kreva Digital",
    metaDescription:
      "Why physical publications and luxury catalogs remain the ultimate symbol of brand permanence in a digital-first era.",
  },
  {
    id: "post-3",
    title: "Micro-Interactions Without the Bloat: Intentional UI Motion",
    slug: "micro-interactions-without-the-bloat",
    excerpt:
      "Motion should clarify intent, not show off a physics engine. How we design 200ms transitions that feel tactile and instantaneous.",
    content: `
      <p>Subtle easing curves and micro-transforms ground a digital interface in physical intuition. When an underline animates across an editorial link in 220ms, it acknowledges user focus without disrupting reading rhythm.</p>
      <h2>Principles of Restrained Digital Motion</h2>
      <p>1. Never delay user intent — animations must complete under 250ms.</p>
      <p>2. Avoid gratuitous parallax that degrades device battery life or triggers vestibular sensitivity.</p>
      <p>3. Use spring physics for physical feedback, but linear curves for structural grid transitions.</p>
    `,
    coverImage:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
    authorName: "Alexander Vance",
    authorRole: "Technical Director",
    publishedAt: "2024-11-20T00:00:00.000Z",
    tags: ["Design Systems", "Typography"],
    readingTime: "3 min read",
    metaTitle: "Micro-Interactions Without the Bloat | Kreva Digital",
    metaDescription:
      "Designing tactile, high-performance UI transitions that respect user intent and technical performance budgets.",
  },
];

export const CLIENT_LOGOS = [
  {
    id: "cli-1",
    name: "Aura Haute Joaillerie",
    logoUrl: "/brand/clients/aura.svg",
    logoAlt: "Aura Haute Joaillerie logo",
    websiteUrl: "https://example.com/aura",
    location: "Mayfair, London",
    status: ContentStatus.PUBLISHED,
    sortOrder: 1,
  },
  {
    id: "cli-2",
    name: "Krom International Logistics",
    logoUrl: "/brand/clients/krom.svg",
    logoAlt: "Krom International Logistics logo",
    websiteUrl: "https://example.com/krom",
    location: "Rotterdam & Zurich",
    status: ContentStatus.PUBLISHED,
    sortOrder: 2,
  },
  {
    id: "cli-3",
    name: "Vellum Architecture Press",
    logoUrl: "/brand/clients/vellum.svg",
    logoAlt: "Vellum Architecture Press logo",
    websiteUrl: "https://example.com/vellum",
    location: "Milan & Basel",
    status: ContentStatus.PUBLISHED,
    sortOrder: 3,
  },
  {
    id: "cli-4",
    name: "Strata Global Markets",
    logoUrl: "/brand/clients/strata.svg",
    logoAlt: "Strata Global Markets logo",
    websiteUrl: "https://example.com/strata",
    location: "London & New York",
    status: ContentStatus.PUBLISHED,
    sortOrder: 4,
  },
  {
    id: "cli-5",
    name: "Monolith Solid Furnishings",
    logoUrl: "/brand/clients/monolith.svg",
    logoAlt: "Monolith Solid Furnishings logo",
    websiteUrl: "https://example.com/monolith",
    location: "Copenhagen",
    status: ContentStatus.PUBLISHED,
    sortOrder: 5,
  },
  {
    id: "cli-6",
    name: "Solace Longevity Institute",
    logoUrl: "/brand/clients/solace.svg",
    logoAlt: "Solace Longevity Institute logo",
    websiteUrl: "https://example.com/solace",
    location: "Geneva",
    status: ContentStatus.PUBLISHED,
    sortOrder: 6,
  },
];

export const STUDIO_TEAM = [
  {
    name: "Alexander Vance",
    role: "Technical Director & Partner",
    bio: "Former lead systems architect. Focuses on Next.js performance benchmarks, database modeling, and distributed cloud applications.",
    photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Helena Rostova",
    role: "Design Director & Partner",
    bio: "Specializing in Swiss typographic systems, bespoke wordmarks, luxury print production, and brand architecture.",
    photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Julian Chen",
    role: "Senior Full-Stack Engineer",
    bio: "Specialist in React Server Components, TypeScript architecture, PostgreSQL indexing, and API integrations.",
    photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Clara Moreau",
    role: "Editorial & Print Specialist",
    bio: "Expert in Swiss grid layouts, luxury paper stock finishing, bookbindery, and high-finish corporate folios.",
    photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80",
  },
];
