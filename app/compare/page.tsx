import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';
import { ComparePageClient } from '@/components/features/compare-page-client';
import { Metadata } from 'next';
import { serializeSalary } from '@/lib/formatting';

export const revalidate = 0; // Dynamic Page

export const metadata: Metadata = {
  title: 'Compare Career Packages Side-by-Side | TalentDash',
  description: 'Side-by-side comparison tool for compensation packages. Calculate base salary, bonus, and stock deltas between roles, locations, and levels.',
  alternates: {
    canonical: 'http://localhost:3000/compare'
  }
};

// In-memory cache for comparison dropdown selectors list
let cachedSalaries: any[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 15 * 1000; // 15 seconds

export default async function ComparePage() {
  const now = Date.now();
  let allSalaries: any[] = [];

  if (cachedSalaries && (now - cacheTimestamp < CACHE_TTL)) {
    allSalaries = cachedSalaries;
  } else {
    // Fetch all verified salaries to populate the comparison dropdown selectors
    const allSalariesRaw = await queryDbWithRetry(() => prisma.salary.findMany({
      where: {
        is_verified: true
      },
      orderBy: {
        company: {
          name: 'asc'
        }
      },
      include: {
        company: true
      }
    }));
    allSalaries = allSalariesRaw.map(serializeSalary);
    cachedSalaries = allSalaries;
    cacheTimestamp = now;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#222222]">Offer & Package Comparator</h1>
        <p className="mt-1.5 text-sm text-[#717171]">Select any two salary submissions to run side-by-side compensation reviews and delta calculations.</p>
      </div>

      <ComparePageClient allSalaries={allSalaries} />
    </div>
  );
}
