# TalentDash - Compensation Intelligence Platform

TalentDash is a high-performance, structured career intelligence engine designed to provide comparable, decision-ready salary data at internet scale with near-zero infrastructure cost. 

This repository implements the full-stack Intern Trial Task using Next.js 15 (App Router), Tailwind CSS, TypeScript, and Prisma ORM with PostgreSQL.

---

## 🚀 Getting Started

Follow these steps to run the project locally on your machine in under 5 minutes.

### 1. Prerequisites
Ensure you have **Node.js v20+** and **npm** installed on your system.

### 2. Environment Variables
Create a `.env` file in the root directory of the project and specify your PostgreSQL database connection URL. 
```env
DATABASE_URL="postgresql://user:password@host:port/dbname?sslmode=require"
```
*(If you are developing locally without an active cloud database, you can run `npx prisma dev` in a separate terminal to spin up a local instance, and then use the `DATABASE_URL` printed in its logs).*

### 3. Setup Database & Seed Data
Synchronize your schema and seed the database with 64 verified, normalized salary entries:
```bash
# Push schema & constraints directly to the database
npx prisma db push

# Seed the database (runs normalisation, edge cases, and calculates total compensation)
npx prisma db seed
```

### 4. Run Development Server
Start the Next.js development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to inspect the application.

### 5. Build for Production
To generate optimized production bundles and statically pre-render routes:
```bash
npm run build
```

---

## 🛠️ Tech Stack & Key Integrations

*   **Framework**: Next.js 15 (App Router, Strict TypeScript)
*   **Styling**: Vanilla Tailwind CSS (No component libraries like ShadCN, MUI, or Radix to minimize bundle sizes and maximize UI control)
*   **Database ORM**: Prisma ORM (Version 7) with a singleton connection pool adapter (`@prisma/adapter-pg`)
*   **Database**: Serverless PostgreSQL via Neon

---

## 📖 Architecture Decisions

### 1. Static vs. ISR vs. Dynamic Rendering

To achieve maximum edge caching and minimize expensive database reads, pages are rendered using distinct strategies:

*   **Homepage (`/`) — ISR (`revalidate: 3600`)**:
    *   *Why:* The homepage compiles metrics (total salaries, company index count) and trending company lists. Updating this page once per hour keeps stats fresh while completely insulating the database from homepage traffic spikes.
*   **Company Page (`/companies/[slug]`) — Static (`generateStaticParams`)**:
    *   *Why:* Individual company profiles change very rarely. We fetch all unique company slugs at build time and pre-compile static HTML. This delivers sub-second load times (LCP < 1.5s) and guarantees search engines can crawl corporate profiles with zero latency.
*   **Salary Dashboard (`/salaries`) — Dynamic (Server Component)**:
    *   *Why:* This page reads active query parameters (filters) on the server. Since users search, filter, and paginate, it must be evaluated on-demand. By keeping the query logic on the server, we fetch *only the requested 25 rows* from the database and ship **zero client-side JS** for rendering the table.
*   **Compare Page (`/compare`) — Static Shell + Suspense client hydration**:
    *   *Why:* We pre-render the layout shell statically. The comparison selectors and delta tables use `useSearchParams()` to synchronize dropdown states with the URL parameters (`s1`, `s2`), ensuring that comparison links are fully shareable.

### 2. Page-Based vs. Cursor-Based Pagination

*   **Page-Based Pagination (`?page=X`) was chosen** over cursor-based pagination.
*   *Rationale:* TalentDash is an organic SEO acquisition business. Search engine crawlers (Googlebot) need to crawl and index all data records. Page-based pagination creates discoverable, indexable URLs (e.g., `/salaries?page=3`) that search bots can systematically map. Cursor-based pagination is ideal for infinite scroll feeds (e.g., social feeds), but poor for directory search indexability and user jump-to navigation.

### 3. Caching TTL Configurations (FS3)

We configure the following `Cache-Control` headers for CDN edge caching:
*   **`/api/salaries`**: `s-maxage=300, stale-while-revalidate=3600`
    *   *Why:* Allows the Cloudflare CDN edge to cache filtering query results for 5 minutes. If requests occur within 1 hour, the edge serves the cached content while fetching fresh data in the background. This balances data freshness with database resource preservation.
*   **`/api/companies/:slug`**: `s-maxage=3600, stale-while-revalidate=86400`
    *   *Why:* Company metadata changes very infrequently. Caching the API response at the edge for 1 hour (revalidating over 24 hours) ensures the static page builder and any external scrapers load records instantly.

### 4. Scope Choices & What We Would Build Differently with More Time

*   **What was NOT built**:
    *   *Authentication & Session Walls:* Omitted to keep the platform fully accessible without signup, making review frictionless.
    *   *Automated Scraper Daemon:* The scraping pipeline is fully simulated by our Prisma seeding script. It inputs messy mock strings, runs them through the programmatic clean-up + alias matching pipeline, and populates the models.
*   **What we would build with another day**:
    *   *Advanced Charting:* Incorporate boxplot visualizations on `/companies/[slug]` showing standard deviation quantiles (P10, P25, P50, P75, P90) instead of just stacked distribution bars.
    *   *Auto-Complete:* Add Postgres full-text indexing (`tsvector`) or Typesense integration for instant typing autocompletion in search filters.
