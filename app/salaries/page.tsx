import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';
import { FilterBar } from '@/components/features/filter-bar';
import { SalaryTable } from '@/components/features/salary-table';
import { Level, Currency } from '@prisma/client';
import { Metadata } from 'next';
import { serializeSalary } from '@/lib/formatting';

export const revalidate = 0; // Dynamic page

// Simple in-memory cache for distinct filter drop-downs
let cachedRoles: string[] | null = null;
let cachedLocations: string[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 30 * 1000; // 30 seconds

interface PageProps {
  searchParams: Promise<{
    company?: string;
    role?: string;
    level?: string | string[];
    location?: string;
    currency?: string;
    sort?: string;
    page?: string;
    limit?: string;
  }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const companyStr = params.company ? `${params.company} ` : '';
  const roleStr = params.role ? `${params.role} ` : 'Software Engineer ';
  const title = `${companyStr}${roleStr}Salaries in India — L3 to L5 | TalentDash`;
  const description = `Explore verified, comparable, level-aware ${roleStr.toLowerCase()}salaries at ${companyStr || 'top companies'} in India. Search base pay, stock, and total compensation.`;
  
  return {
    title,
    description,
    alternates: {
      canonical: 'http://localhost:3000/salaries'
    },
    openGraph: {
      title,
      description,
      url: 'http://localhost:3000/salaries',
      type: 'website'
    }
  };
}

export default async function SalariesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  
  // Parse params
  const company = params.company || '';
  const role = params.role || '';
  const location = params.location || '';
  const currency = (params.currency === 'USD' ? 'USD' : 'INR') as 'INR' | 'USD';
  const sort = params.sort || 'total_comp_desc';
  
  let page = parseInt(params.page || '1', 10);
  let limit = parseInt(params.limit || '25', 10);
  if (isNaN(page) || page < 1) page = 1;
  if (isNaN(limit) || limit < 1) limit = 25;
  if (limit > 100) limit = 100;

  // Level parsing (can be string or array)
  let levelList: string[] = [];
  if (params.level) {
    if (Array.isArray(params.level)) {
      levelList = params.level;
    } else {
      levelList = [params.level];
    }
  }
  const verifiedLevels = levelList.filter(lvl => Object.values(Level).includes(lvl as Level)) as Level[];

  // Database filters
  const where: any = {
    is_verified: true
  };

  if (company) {
    where.company = {
      name: {
        contains: company,
        mode: 'insensitive'
      }
    };
  }

  if (role) {
    where.role = {
      contains: role,
      mode: 'insensitive'
    };
  }

  if (verifiedLevels.length > 0) {
    where.level = {
      in: verifiedLevels
    };
  }

  if (location) {
    where.location = {
      contains: location,
      mode: 'insensitive'
    };
  }

  // Sorting
  let orderBy: any = {};
  if (sort === 'total_comp_asc') {
    orderBy = { total_compensation: 'asc' };
  } else if (sort === 'date_desc') {
    orderBy = { submitted_at: 'desc' };
  } else {
    orderBy = { total_compensation: 'desc' };
  }

  // Fetch unique roles and locations for dropdowns with 30s in-memory caching
  const now = Date.now();
  let allRoles: string[] = [];
  let allLocations: string[] = [];

  if (cachedRoles && cachedLocations && (now - cacheTimestamp < CACHE_TTL)) {
    allRoles = cachedRoles;
    allLocations = cachedLocations;
  } else {
    const distinctRoles = await queryDbWithRetry(() => prisma.salary.findMany({
      where: { is_verified: true },
      select: { role: true },
      distinct: ['role']
    }));

    const distinctLocations = await queryDbWithRetry(() => prisma.salary.findMany({
      where: { is_verified: true },
      select: { location: true },
      distinct: ['location']
    }));

    allRoles = distinctRoles.map(x => x.role).sort();
    allLocations = distinctLocations.map(x => x.location).sort();
    
    cachedRoles = allRoles;
    cachedLocations = allLocations;
    cacheTimestamp = now;
  }

  // Fetch count and paginated list
  const totalCount = await queryDbWithRetry(() => prisma.salary.count({ where }));
  const salariesRaw = await queryDbWithRetry(() => prisma.salary.findMany({
    where,
    orderBy,
    skip: (page - 1) * limit,
    take: limit,
    include: {
      company: true
    }
  }));
  const salaries = salariesRaw.map(serializeSalary);

  const totalPages = Math.ceil(totalCount / limit);

  // Generate dataset schema markup
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    'name': 'TalentDash Compensation Dataset',
    'description': 'Aggregated, level-aware career salary statistics across various technology companies in India.',
    'url': 'http://localhost:3000/salaries',
    'license': 'https://creativecommons.org/licenses/by/4.0/',
    'creator': {
      '@type': 'Organization',
      'name': 'TalentDash'
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* JSON-LD Script tag */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#222222]">Compensation Intelligence Dashboard</h1>
        <p className="mt-1.5 text-sm text-[#717171]">Explore verified salaries, filters, and standard mapping across tech tiers.</p>
      </div>

      <FilterBar
        initialCompany={company}
        initialRole={role}
        initialLevels={verifiedLevels}
        initialLocation={location}
        initialCurrency={currency}
        allRoles={allRoles}
        allLocations={allLocations}
      />

      <SalaryTable
        salaries={salaries}
        totalCount={totalCount}
        page={page}
        limit={limit}
        totalPages={totalPages}
        currency={currency}
        sort={sort}
      />
    </div>
  );
}
