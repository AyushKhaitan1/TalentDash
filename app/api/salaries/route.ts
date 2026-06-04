import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';
import { Level, Currency } from '@prisma/client';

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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse filters
    const company = searchParams.get('company')?.trim();
    const role = searchParams.get('role')?.trim();
    const level = searchParams.get('level')?.trim() as Level | null;
    const location = searchParams.get('location')?.trim();
    const currency = searchParams.get('currency')?.trim() as Currency | null;
    const sort = searchParams.get('sort')?.trim() || 'total_comp_desc';
    
    let page = parseInt(searchParams.get('page') || '1', 10);
    let limit = parseInt(searchParams.get('limit') || '25', 10);
    
    // Limit caps
    if (isNaN(page) || page < 1) page = 1;
    if (isNaN(limit) || limit < 1) limit = 25;
    if (limit > 100) limit = 100;

    // Build Prisma query clauses
    const where: any = {
      is_verified: true // Only verified by default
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

    if (level && Object.values(Level).includes(level)) {
      where.level = level;
    }

    if (location) {
      where.location = {
        contains: location,
        mode: 'insensitive'
      };
    }

    if (currency && Object.values(Currency).includes(currency)) {
      where.currency = currency;
    }

    // Sorting
    let orderBy: any = {};
    if (sort === 'total_comp_asc') {
      orderBy = { total_compensation: 'asc' };
    } else if (sort === 'date_desc') {
      orderBy = { submitted_at: 'desc' };
    } else {
      // Default: total_comp_desc
      orderBy = { total_compensation: 'desc' };
    }

    // Execute queries using retry logic
    const total = await queryDbWithRetry(() => prisma.salary.count({ where }));
    const data = await queryDbWithRetry(() => prisma.salary.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        company: true
      }
    }));

    const totalPages = Math.ceil(total / limit);

    const serializedData = data.map(serializeSalary);

    const response = NextResponse.json({
      data: serializedData,
      meta: {
        total,
        page,
        limit,
        totalPages
      }
    });

    // Cache-Control headers as requested
    response.headers.set('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
    return response;
  } catch (error) {
    console.error('Failed to get salaries:', error);
    return NextResponse.json(
      { error: true, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
