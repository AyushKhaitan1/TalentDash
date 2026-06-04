import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';
import { Level } from '@prisma/client';

function serializeSalary(s: any) {
  return {
    ...s,
    base_salary: Number(s.base_salary),
    bonus: Number(s.bonus),
    stock: Number(s.stock),
    total_compensation: Number(s.total_compensation),
    confidence_score: Number(s.confidence_score)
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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    
    // Find company
    const company = await queryDbWithRetry(() => prisma.company.findUnique({
      where: { slug: slug.toLowerCase().trim() }
    }));

    if (!company) {
      return NextResponse.json(
        { error: true, message: 'Company not found' },
        { status: 404 }
      );
    }

    // Get all verified salaries for company
    const salaries = await queryDbWithRetry(() => prisma.salary.findMany({
      where: {
        company_id: company.id,
        is_verified: true
      },
      orderBy: {
        total_compensation: 'desc'
      }
    }));

    // Calculate statistical median
    const tcValues = salaries.map(s => Number(s.total_compensation));
    const medianTotalComp = computeMedian(tcValues);

    // Calculate level distribution
    const levelDistribution: { [key in Level]?: number } = {};
    for (const s of salaries) {
      levelDistribution[s.level] = (levelDistribution[s.level] || 0) + 1;
    }

    const serializedSalaries = salaries.map(serializeSalary);

    const response = NextResponse.json({
      company,
      salaries: serializedSalaries,
      median_total_compensation: medianTotalComp,
      level_distribution: levelDistribution
    });

    // Cache-Control headers as requested
    response.headers.set('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
    return response;
  } catch (error) {
    console.error('Failed to get company:', error);
    return NextResponse.json(
      { error: true, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
