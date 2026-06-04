import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';
import { SalaryTable } from '@/components/features/salary-table';
import { Level } from '@prisma/client';
import { formatCurrencyString, serializeSalary } from '@/lib/formatting';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';

export const revalidate = 3600; // ISR revalidate every hour

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    sort?: string;
    page?: string;
    currency?: string;
  }>;
}

export async function generateStaticParams() {
  const dbUrl = process.env.DATABASE_URL || '';
  if (!dbUrl || dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1') || dbUrl.includes('51213') || dbUrl.includes('51214')) {
    console.warn("Skipping static page pre-generation at build time (using local or empty DATABASE_URL)");
    return [];
  }

  try {
    // Query all unique slugs from database at build time
    const companies = await queryDbWithRetry(() => prisma.company.findMany({
      select: { slug: true }
    }));
    return companies.map(c => ({ slug: c.slug }));
  } catch (error) {
    console.error("Failed to query companies at build time, returning empty list:", error);
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const company = await queryDbWithRetry(() => prisma.company.findUnique({
    where: { slug }
  }));

  if (!company) {
    return {
      title: 'Company Not Found'
    };
  }

  const title = `Software Engineer Salaries at ${company.name} India — L3 to L5 | TalentDash`;
  const description = `Discover salaries, bonus breakdowns, stock options, levels mapping, and interview insights at ${company.name} India.`;
  
  return {
    title,
    description,
    alternates: {
      canonical: `http://localhost:3000/companies/${slug}`
    },
    openGraph: {
      title,
      description,
      url: `http://localhost:3000/companies/${slug}`,
      type: 'website'
    }
  };
}

function computeMedian(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 !== 0) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export default async function CompanyPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const sparams = await searchParams;

  const company = await queryDbWithRetry(() => prisma.company.findUnique({
    where: { slug }
  }));

  if (!company) {
    notFound();
  }

  const currency = (sparams.currency === 'USD' ? 'USD' : 'INR') as 'INR' | 'USD';
  const sort = sparams.sort || 'total_comp_desc';
  let page = parseInt(sparams.page || '1', 10);
  if (isNaN(page) || page < 1) page = 1;

  // Query all verified salaries for this company
  const allSalaries = await queryDbWithRetry(() => prisma.salary.findMany({
    where: {
      company_id: company.id,
      is_verified: true
    },
    orderBy: {
      total_compensation: 'desc'
    },
    include: {
      company: true
    }
  }));

  const totalCount = allSalaries.length;

  // Median compensation calculations
  const tcValues = allSalaries.map(s => Number(s.total_compensation) / 100); // Standard units
  const medianTC = computeMedian(tcValues);
  const minTC = tcValues.length > 0 ? Math.min(...tcValues) : 0;
  const maxTC = tcValues.length > 0 ? Math.max(...tcValues) : 0;

  // Level distribution calculation
  const levelCounts: { [key in Level]?: number } = {};
  for (const s of allSalaries) {
    levelCounts[s.level] = (levelCounts[s.level] || 0) + 1;
  }

  const levelDistribution = Object.entries(levelCounts).map(([lvl, count]) => ({
    level: lvl,
    count: count as number,
    percentage: totalCount > 0 ? ((count as number) / totalCount) * 100 : 0
  })).sort((a, b) => b.count - a.count);

  // Paginated salaries to render in the table
  const limit = 25;
  const totalPages = Math.ceil(totalCount / limit);
  const paginatedSalaries = allSalaries.slice((page - 1) * limit, page * limit).map(serializeSalary);

  // Level colors
  const getLevelColor = (level: string) => {
    const lvl = level.toUpperCase();
    if (lvl === 'L3' || lvl === 'SDE_I' || lvl === 'IC3') return '#64748B'; // slate
    if (lvl === 'L4' || lvl === 'SDE_II' || lvl === 'IC4') return '#3B82F6'; // blue
    if (lvl === 'L5' || lvl === 'SDE_III' || lvl === 'IC5') return '#6366F1'; // indigo
    if (lvl === 'L6' || lvl === 'STAFF') return '#A855F7'; // purple
    if (lvl === 'PRINCIPAL') return '#1E3A8A'; // navy
    return '#6B7280';
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#717171]">
        <Link href="/" className="hover:text-[#FF5A5F] transition-colors">Home</Link>
        <span>›</span>
        <Link href="/salaries" className="hover:text-[#FF5A5F] transition-colors">Salaries</Link>
        <span>›</span>
        <span className="text-[#222222] font-semibold">{company.name}</span>
      </div>

      {/* Header Snapshot Block */}
      <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:justify-between md:items-center gap-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#222222]">{company.name}</h1>
            <span className="inline-flex items-center rounded-md bg-[#FF5A5F]/10 px-2.5 py-0.5 text-xs font-bold text-[#FF5A5F]">
              {company.industry}
            </span>
          </div>
          <p className="text-sm text-[#484848]">
            Headquarters: <span className="font-semibold text-[#222222]">{company.headquarters}</span>
            {company.founded_year && <> • Founded: <span className="font-semibold text-[#222222]">{company.founded_year}</span></>}
            {company.headcount_range && <> • Size: <span className="font-semibold text-[#222222]">{company.headcount_range} employees</span></>}
          </p>
        </div>

        <div className="flex flex-wrap gap-4 shrink-0">
          <Link
            href={`/compare?c1=${company.slug}`}
            className="rounded-full bg-white border border-[#EBEBEB] px-6 py-3 text-sm font-bold text-[#222222] hover:bg-[#F2F2F2] hover:scale-105 transition-all shadow-sm"
          >
            Compare Company
          </Link>
          <Link
            href="/salaries"
            className="rounded-full bg-[#FF5A5F] px-6 py-3 text-sm font-bold text-white hover:bg-[#ff5a5f]/90 hover:scale-105 transition-all shadow-md"
          >
            Explore Dashboard
          </Link>
        </div>
      </div>

      {/* Stats Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Median total comp card */}
        <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm text-center">
          <span className="text-xs font-bold text-[#717171] uppercase tracking-wider">Median Total Comp</span>
          <span className="block text-3xl font-extrabold text-[#0369A1] font-mono mt-3">
            {formatCurrencyString(medianTC, currency)}
          </span>
          <span className="block text-xs text-[#717171] mt-2">Aggregated statistical median</span>
        </div>

        {/* Min-Max range card */}
        <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm text-center">
          <span className="text-xs font-bold text-[#717171] uppercase tracking-wider">Compensation Range</span>
          <span className="block text-xl font-bold text-[#222222] font-mono mt-3">
            {formatCurrencyString(minTC, currency)} – {formatCurrencyString(maxTC, currency)}
          </span>
          <span className="block text-xs text-[#717171] mt-3">Minimum to Maximum span</span>
        </div>

        {/* Submissions count card */}
        <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm text-center">
          <span className="text-xs font-bold text-[#717171] uppercase tracking-wider">Submissions Count</span>
          <span className="block text-3xl font-extrabold text-[#222222] mt-3">
            {totalCount} entries
          </span>
          <span className="block text-xs text-[#008A05] font-semibold mt-2">● 100% verified data</span>
        </div>
      </div>

      {/* Level distribution bar */}
      <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#222222] mb-4">Level Distribution</h2>
        {totalCount > 0 ? (
          <div className="space-y-6">
            {/* Horizontal stacked distribution bar */}
            <div className="h-6 w-full rounded-full overflow-hidden flex bg-gray-100">
              {levelDistribution.map((item) => (
                <div
                  key={item.level}
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: getLevelColor(item.level)
                  }}
                  title={`${item.level}: ${item.count} entries (${item.percentage.toFixed(1)}%)`}
                  className="h-full transition-all hover:opacity-95"
                />
              ))}
            </div>

            {/* Labels and legends */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {levelDistribution.map((item) => (
                <div key={item.level} className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: getLevelColor(item.level) }}
                  />
                  <div>
                    <span className="text-xs font-bold text-[#222222]">{item.level}</span>
                    <span className="block text-[10px] text-[#717171]">{item.count} entries ({item.percentage.toFixed(1)}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-[#717171]">No salary submissions yet to map distribution.</p>
        )}
      </div>

      {/* Salary table list for company */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#222222]">Salary Data Stream for {company.name}</h2>
        <SalaryTable
          salaries={paginatedSalaries}
          totalCount={totalCount}
          page={page}
          limit={limit}
          totalPages={totalPages}
          currency={currency}
          sort={sort}
        />
      </div>
    </div>
  );
}
