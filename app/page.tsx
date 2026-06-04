import Link from 'next/link';
import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';
import { formatCurrencyString, serializeSalary } from '@/lib/formatting';

// Enforce Incremental Static Regeneration (ISR) - revalidate every hour (3600 seconds)
export const revalidate = 3600;

export default async function Home() {
  // Query database metrics dynamically for the landing page
  const totalSalaries = await queryDbWithRetry(() => prisma.salary.count({ where: { is_verified: true } }));
  const totalCompanies = await queryDbWithRetry(() => prisma.company.count());

  // Get top 6 trending companies sorted by number of salaries
  const trendingCompanies = await queryDbWithRetry(() => prisma.company.findMany({
    take: 6,
    include: {
      _count: {
        select: { salaries: { where: { is_verified: true } } }
      }
    },
    orderBy: {
      salaries: {
        _count: 'desc'
      }
    }
  }));

  // Get latest 3 verified salary submissions
  const recentSubmissionsRaw = await queryDbWithRetry(() => prisma.salary.findMany({
    take: 3,
    where: { is_verified: true },
    orderBy: {
      submitted_at: 'desc'
    },
    include: {
      company: true
    }
  }));
  const recentSubmissions = recentSubmissionsRaw.map(serializeSalary);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <div className="text-center py-12 sm:py-16">
        <h1 className="text-4xl font-extrabold tracking-tight text-[#222222] sm:text-5xl md:text-6xl">
          Explore. Compare. <span className="text-[#FF5A5F]">Grow.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-[#484848] sm:text-xl">
          Discover structured, comparable, decision-ready career and salary data served at internet scale with near-zero infrastructure cost.
        </p>

        {/* Search Bar / Call to Action Widget */}
        <div className="mt-10 flex flex-col sm:flex-row justify-center items-center gap-4">
          <Link
            href="/salaries"
            className="w-full sm:w-auto rounded-full bg-[#FF5A5F] px-8 py-4 text-base font-bold text-white shadow-lg hover:bg-[#ff5a5f]/90 hover:scale-105 transition-all text-center"
          >
            Explore Salaries Dashboard
          </Link>
          <Link
            href="/compare"
            className="w-full sm:w-auto rounded-full bg-white border border-[#EBEBEB] px-8 py-4 text-base font-bold text-[#222222] shadow-sm hover:bg-[#F2F2F2] hover:scale-105 transition-all text-center"
          >
            Compare Packages Side-by-Side
          </Link>
        </div>
      </div>

      {/* Statistics Banner */}
      <div className="grid grid-cols-2 gap-6 md:grid-cols-4 mb-16">
        {[
          { label: 'Verified Salaries', val: `${totalSalaries} entries` },
          { label: 'Indexed Companies', val: `${totalCompanies} companies` },
          { label: 'Active Users', val: '120k+ monthly' },
          { label: 'Platform cost', val: 'Near-zero infra' }
        ].map((s, idx) => (
          <div key={idx} className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm text-center">
            <span className="block text-xs font-semibold text-[#717171] uppercase tracking-wider">
              {s.label}
            </span>
            <span className="block mt-2 text-2xl font-bold text-[#222222]">
              {s.val}
            </span>
          </div>
        ))}
      </div>

      {/* Main Content Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Trending Companies */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#222222] tracking-tight mb-4">
              Trending Companies
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {trendingCompanies.map((c) => (
                <Link
                  key={c.id}
                  href={`/companies/${c.slug}`}
                  className="flex items-center justify-between p-4 rounded-xl border border-[#EBEBEB] hover:border-[#FF5A5F] hover:bg-[#F7F7F7] transition-all group"
                >
                  <div>
                    <span className="font-bold text-[#222222] group-hover:text-[#FF5A5F] transition-colors">
                      {c.name}
                    </span>
                    <span className="block text-xs text-[#717171]">
                      {c.industry} • {c.headquarters}
                    </span>
                  </div>
                  <span className="text-xs font-semibold bg-[#F2F2F2] group-hover:bg-[#FF5A5F]/10 group-hover:text-[#FF5A5F] px-2.5 py-1 rounded-full transition-colors">
                    {c._count.salaries} {c._count.salaries === 1 ? 'salary' : 'salaries'}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Tools & Resources */}
          <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#222222] tracking-tight mb-4">
              Tools & Resources
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { title: 'Salary Dashboard', desc: 'Dense level-aware filters.', link: '/salaries' },
                { title: 'Offer Comparator', desc: 'Side-by-side delta view.', link: '/compare' },
                { title: 'Ingest API', desc: 'Integrate scrapers and data pipelines.', link: '/ingest-api' }
              ].map((tool, idx) => (
                <Link
                  key={idx}
                  href={tool.link}
                  className="p-4 rounded-xl border border-[#EBEBEB] hover:border-[#FF5A5F] hover:bg-[#F7F7F7] transition-all flex flex-col justify-between"
                >
                  <span className="font-bold text-sm text-[#222222]">{tool.title}</span>
                  <span className="text-xs text-[#717171] mt-2">{tool.desc}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Recent Submissions */}
        <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm h-fit">
          <h2 className="text-xl font-bold text-[#222222] tracking-tight mb-4">
            Recent Submissions
          </h2>
          <div className="space-y-4">
            {recentSubmissions.map((s) => (
              <div key={s.id} className="p-4 rounded-xl border border-[#EBEBEB] flex flex-col justify-between gap-2 bg-[#F7F7F7]/50">
                <div className="flex justify-between items-start">
                  <div>
                    <Link href={`/companies/${s.company.slug}`} className="font-bold text-sm text-[#222222] hover:text-[#FF5A5F] hover:underline">
                      {s.company.name}
                    </Link>
                    <span className="block text-xs text-[#717171]">{s.role} ({s.level})</span>
                  </div>
                  <span className="text-sm font-bold text-[#0369A1] font-mono">
                    {formatCurrencyString(Number(s.total_compensation) / 100, 'INR')}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[10px] text-[#717171] border-t border-[#EBEBEB] pt-2">
                  <span>Location: {s.location}</span>
                  <span>{new Date(s.submitted_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
