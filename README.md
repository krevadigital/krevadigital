# Kreva Digital — Production Agency & Admin CMS Platform

> **"Brand identity, design & custom software built to stand out."**  
> Kreva Digital is a full-service creative and engineering studio partnering with ambitious businesses to engineer distinctive visual identities, tactile print publications, and high-performance websites and software.

---

## 1. System Architecture & Tech Stack

- **Framework**: Next.js 15+ (App Router) with TypeScript (strict mode enabled).
- **Styling**: Tailwind CSS v4 using CSS design variables, warm paper off-white palette (`#F5F3EE`), British racing green accent (`#1A3B2B`), and terracotta warmth (`#C8481D`).
- **Typography**: Display serif (*Instrument Serif*) paired with Swiss grotesk (*Inter Tight*).
- **Database**: PostgreSQL with Prisma ORM (17 relational models including full activity audit trail).
- **Authentication**: Clerk (`@clerk/nextjs`) securing `/admin/*` via edge middleware and multi-tier server-side guards. Public signup is disabled; access is gated to verified emails in `ADMIN_EMAILS`.
- **Motion**: Framer Motion configured for subtle, restrained micro-interactions (200–400ms duration).
- **Forms & Validation**: React Hook Form with Zod schemas for both client-side and server-side validation.
- **Media & Photography**: Cloudinary signed uploads served via Next.js optimized `<Image />` tags.
- **Transactional Emails**: Gmail SMTP (`nodemailer`) automation delivering studio enquiry notifications and instant customer auto-reply confirmations.
- **SEO & Social Graph**: Structured JSON-LD (`CreativeWork`, `FAQPage`, `Article`, `LocalBusiness`), dynamic `sitemap.ts`, `robots.ts`, OpenGraph cards, and 301 URL redirects.

---

## 2. Directory Structure

```
├── actions/                   # Server Actions (CRUD, Auth-Guarded, Revalidating)
│   ├── categories.ts          # Category taxonomy management & reassignment safeguards
│   ├── enquiries.ts           # Enquiry submission, status workflow, notes log
│   ├── media.ts               # Media vault & CDN indexing
│   ├── posts.ts               # Long-form article & essay publishing
│   ├── projects.ts            # Case study management, galleries, SEO audit
│   ├── settings.ts            # Studio coordinates & global SEO defaults
│   └── testimonials.ts        # Client endorsements & rating management
├── app/
│   ├── (admin)/admin/         # CMS Backoffice Layout & Modules
│   │   ├── (dashboard)/       # Authenticated Admin Dashboard
│   │   │   ├── blog/          # Editorial Manager (Index, New, [id])
│   │   │   ├── categories/    # Taxonomy Manager & reassignment safeguards
│   │   │   ├── clients/       # Patron Marks & Team Leadership
│   │   │   ├── enquiries/     # Leads CRM, Status Pipeline & CSV Export
│   │   │   ├── media/         # Cloudinary Photography Vault & CDN Copy
│   │   │   ├── projects/      # Portfolio & Case Study CRUD (New, [id])
│   │   │   ├── services/      # Studio Capabilities & Deliverables
│   │   │   ├── settings/      # Studio Coordinates & Global SEO Defaults
│   │   │   ├── testimonials/  # Client Endorsements & Ratings
│   │   │   └── page.tsx       # Studio Overview Metrics & Audit Stream
│   │   ├── access-denied/     # Branded 403 Forbidden State
│   │   └── login/             # Styled Clerk Sign-In (Signup Disabled)
│   ├── (site)/                # Public Editorial Website
│   │   ├── about/             # Studio Philosophy, Values & Leadership
│   │   ├── blog/              # Public Journal & Reader (/blog/[slug])
│   │   ├── contact/           # Multi-Step Commission Enquiry Engine
│   │   ├── portfolio/         # Dynamic Taxonomy Filter & Case Studies
│   │   ├── services/          # Capabilities Overview & Detail Pages
│   │   └── page.tsx           # Homepage (Sections 01–07)
│   ├── api/                   # API Route Handlers (Upload, Webhooks)
│   ├── error.tsx              # Custom Editorial Runtime Error Boundary
│   ├── not-found.tsx          # Custom Editorial 404 Archive State
│   ├── robots.ts              # Search Engine Crawler Directives
│   └── sitemap.ts             # Dynamic XML Sitemap Indexer
├── components/
│   ├── admin/                 # Admin Dashboard Components (shadcn/ui-inspired)
│   ├── site/                  # Bespoke Hand-Crafted Public Studio Components
│   └── ui/                    # Base UI Primitives (Button, Inputs)
├── lib/
│   ├── auth.ts                # Server-Side Clerk RBAC & Admin Allowlist Guard
│   ├── cloudinary.ts          # Signed Upload Signature Generator
│   ├── constants.ts           # Studio Brand Tokens & Physical Coordinates
│   ├── data.ts                # Data Access Layer with Database-to-Fallback Graceful Mode
│   ├── email.ts               # Gmail SMTP (Nodemailer) Email Templates
│   ├── fallback-data.ts       # Curated Realistic Editorial Studio Datasets
│   ├── prisma.ts              # Singleton Prisma Client Instance
│   └── validations/           # Zod Validation Schemas
├── prisma/
│   ├── schema.prisma          # 17 Relational Models & Indexes
│   └── seed.ts                # Realistic Production Seed Dataset
├── Dockerfile                 # Multi-Stage Optimized Production Container
└── next.config.ts             # Redirects, Turbopack, Remote Image Domains
```

---

## 3. Environment Variables Setup

Create a `.env` file in the project root based on `.env.example`:

```bash
cp .env.example .env
```

| Key | Description | Example |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (Neon / Supabase / Local) | `postgresql://user:pass@ep-cool.neon.tech/kreva_digital?sslmode=require` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk Publishable API Key | `pk_test_...` |
| `CLERK_SECRET_KEY` | Clerk Secret API Key | `sk_test_...` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Branded Sign-in Route | `/admin/login` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | Post-login Destination | `/admin` |
| `ADMIN_EMAILS` | Comma-separated admin email allowlist | `admin@krevadigital.com,founder@krevadigital.com` |
| `ADMIN_GATE_SECRET` | HMAC-SHA256 signing secret (min 32 chars) for `admin_gate` | `openssl rand -base64 32` |
| `ADMIN_IDLE_MINUTES` | Sliding inactivity timeout in minutes before forced re-login | `20` |
| `ADMIN_MAX_HOURS` | Absolute maximum admin gate lifetime in hours | `8` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`| Cloudinary Cloud Name | `kreva-digital` |
| `CLOUDINARY_API_KEY` | Cloudinary API Key | `123456789012345` |
| `CLOUDINARY_API_SECRET` | Cloudinary API Secret | `abCdeFGhiJkLmNoPQ` |
| `GMAIL_USER` | Gmail sender address for SMTP (2-Step Verification required) | `your_gmail_address@gmail.com` |
| `GMAIL_APP_PASSWORD` | 16-character Google App Password (never use normal password) | `your_16_character_app_password` |
| `ENQUIRY_NOTIFICATION_EMAIL` | Studio inbox receiving client enquiry alerts | `your_receiving_email@gmail.com` |

---

## 4. Local Development Quickstart

### 1. Install Dependencies
```bash
npm install
```

### 2. Generate Prisma Client & Run Database Migrations
```bash
npx prisma generate
npx prisma db push
```

### 3. Seed Realistic Studio Content
Populate the database with curated case studies, monographs, editorial essays, testimonials, and capabilities:
```bash
npm run prisma db seed
# or
npx tsx prisma/seed.ts
```

### 4. Start Next.js Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the public site or [http://localhost:3000/admin](http://localhost:3000/admin) to access the studio console.

---

## 5. Authentication, Admin Gate & Session Security

- **Public Route Protection**: Every public page (`/`, `/about`, `/services/*`, `/portfolio/*`, `/blog/*`, `/contact`) renders without authentication overhead, with zero public links to `/admin`.
- **Two-Layer Admin Gateway**: Access to `/admin/*`, `/api/upload`, and all admin Server Actions requires **both**:
  1. A valid Clerk session whose primary email matches `ADMIN_EMAILS` or `publicMetadata.role` (`admin` / `editor`).
  2. A valid, non-revoked HMAC-SHA256 signed `admin_gate` `httpOnly`, `Secure`, `SameSite=Strict` **session cookie** (no `Max-Age`/`Expires`), backed by `AdminGateSession` in PostgreSQL with sliding idle timeout (`ADMIN_IDLE_MINUTES`, default 20m, refreshed at most once per minute) and an absolute maximum lifetime (`ADMIN_MAX_HOURS`, default 8h).
- **Per-Tab Handshake & No-Server-Data Gate**: On hard navigation or opening `/admin` in a new tab, Next.js Proxy (`proxy.ts`) redirects to `/admin/verify` before rendering any dashboard Server Components or querying dashboard data. A tab must either present a valid `sessionStorage` tab token (for same-tab reloads) or pass a **"Confirm it's you"** Clerk reverification check (`useReverification`).
- **Idle Timer, Tab-Close & BroadcastChannel**:
  - Open admin tabs display a 60-second **"Session expiring in 60 seconds"** modal before automatically signing out at `ADMIN_IDLE_MINUTES`.
  - Tabs send an authenticated, rate-limited heartbeat every 30s (`POST /api/admin/session/heartbeat`).
  - Closing a tab triggers `navigator.sendBeacon` to `/api/admin/session/tab-close`; when no live tabs remain (after a brief 10s reload grace window, or immediately on `Ctrl+Shift+T`), the server revokes `AdminGateSession` so reopening requires a fresh sign-in without affecting other open tabs.
  - Signing out (single session or **Sign out of all devices** via Clerk Backend API) broadcasts across all open admin tabs via `BroadcastChannel`.
- **Anti-Cache Hardening & Audit Log**: All admin routes set `force-dynamic`, `Cache-Control: no-store, no-cache, must-revalidate, private`, `X-Robots-Tag: noindex, nofollow`, and `Clear-Site-Data: "cache"` on logout/redirects. All `ADMIN_LOGIN`, `ADMIN_TAB_VERIFIED`, `ADMIN_LOGOUT`, `ADMIN_LOGOUT_ALL_DEVICES`, `ADMIN_IDLE_TIMEOUT`, and `ADMIN_DENIED_ACCESS` events are recorded in `ActivityLog`.

### Manual Clerk Dashboard Configuration (Recommended)
1. Open the Clerk Dashboard &rarr; **Configure &rarr; Sessions**.
2. Set **Maximum lifetime** and **Inactivity timeout** as low as your Clerk plan permits (for example 8 hours max / 20 minutes inactivity).
3. Disable public self-sign-up if this Clerk instance is exclusively for admin/studio access, and configure `ADMIN_EMAILS` strictly.

### Honest Limits of Browser-Based Session Hardening
No web application can completely override every browser convenience feature, which is why Kreva Digital layers idle expiry, the `admin_gate` cookie, `pagehide` beacons, and per-tab handshakes together:
- **Session Restore / `"Continue where you left off"`**: Chrome, Edge, and Firefox can restore both **session cookies** and `sessionStorage` when a user enables startup session restore or presses `Ctrl+Shift+T`. Our `pagehide` beacon + navigation-type check invalidates closed tabs on the server so reopened tabs (`navigation.type !== "reload"`) are still rejected, unless a browser crash or force-quit prevented `pagehide` from running—in which case the 120s heartbeat TTL revokes the gate after 2 minutes.
- **`pagehide` & Background Tab Throttling**: `pagehide` also fires during page reloads (`F5`), so the server allows a 10-second reload grace window strictly when `NavigationTiming.type === "reload"`. Browsers also throttle timers in background tabs, so if a laptop sleeps or a background tab pauses past the heartbeat TTL, re-entering prompts for reverification or fresh login.
- **Clerk Token Lifetime**: On lower Clerk plans where Dashboard session lifetimes cannot be shortened below days, the app-level `admin_gate` cookie ensures Clerk cookies alone never grant access to `/admin`.

---

## 6. Quote & Enquiry Form (Gmail SMTP)

Prospects requesting a quote interact with a streamlined single-page form (`components/site/quote-form.tsx`):
1. **Required Fields**: Full Name, Email Address, Phone Number, Service Required, and Project Description / Message.
2. **Optional Fields**: Estimated Budget and Expected Timeline.
3. **Honeypot Trap**: Invisible `website_hp` field traps automated bots without friction.
4. **Gmail SMTP Delivery**: Submissions receive a formatted reference code (e.g. `KRV-2026-X8F2`), save to PostgreSQL, send an admin notification via Gmail SMTP (`smtp.gmail.com:465`), and deliver a customer confirmation email.

---

## 7. SEO & Search Engine Authority

- **Structured Data (JSON-LD)**:
  - Homepage & About: `LocalBusiness` / `Organization` schema with coordinates, telephone, and social graph links.
  - Case Studies: `CreativeWork` schema with client attribution and year.
  - Service Detail: `FAQPage` schema automatically parsing service deliverables and FAQs.
  - Insights / Essays: `Article` schema with author biography, reading time, and cover imagery.
- **Automated Metadata Routes**:
  - `app/sitemap.ts`: Dynamic XML sitemap indexing all published services, projects, category archives, and blog posts with `lastModified` timestamps.
  - `app/robots.ts`: Allows search engine crawlers on all public content while locking down `/admin/` and `/api/`.
- **Permanent 301 Redirects**:
  - Clean redirects for legacy URLs: `/work` &rarr; `/portfolio`, `/case-studies` &rarr; `/portfolio`, `/insights` &rarr; `/blog`, `/quote` &rarr; `/contact`.

---

## 8. Production Deployment

### Option A: Vercel + Neon PostgreSQL (Recommended)
1. Push repository to GitHub.
2. Import project into [Vercel](https://vercel.com).
3. Connect a serverless [Neon PostgreSQL](https://neon.tech) database.
4. Set environment variables in Vercel Project Settings.
5. Deploy.

### Option B: Docker Container
Build and run the production container:
```bash
# Build Docker image
docker build -t kreva-digital .

# Run container on port 3000
docker run -p 3000:3000 --env-file .env kreva-digital
```

---

## 9. License & Intellectual Property
All design tokens, layout compositions, typography pairings, and code architecture &copy; 2026 Kreva Digital. Designed and engineered for production deployment.
