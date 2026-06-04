import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';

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
    const s1 = searchParams.get('s1')?.trim();
    const s2 = searchParams.get('s2')?.trim();

    if (!s1 || !s2) {
      return NextResponse.json(
        { error: true, message: 'Both s1 and s2 query parameters are required.' },
        { status: 400 }
      );
    }

    if (s1 === s2) {
      return NextResponse.json(
        { error: true, message: 'The two salary records to compare must be different.' },
        { status: 400 }
      );
    }

    // Get salary records
    const record1 = await queryDbWithRetry(() => prisma.salary.findUnique({
      where: { id: s1 },
      include: { company: true }
    }));

    const record2 = await queryDbWithRetry(() => prisma.salary.findUnique({
      where: { id: s2 },
      include: { company: true }
    }));

    if (!record1 || !record2) {
      return NextResponse.json(
        { error: true, message: 'One or both of the salary records could not be found.' },
        { status: 404 }
      );
    }

    // Calculate deltas: Record 1 minus Record 2
    const base_delta = Number(record1.base_salary) - Number(record2.base_salary);
    const bonus_delta = Number(record1.bonus) - Number(record2.bonus);
    const stock_delta = Number(record1.stock) - Number(record2.stock);
    const tc_delta = Number(record1.total_compensation) - Number(record2.total_compensation);
    const experience_delta = record1.experience_years - record2.experience_years;

    return NextResponse.json({
      record1: serializeSalary(record1),
      record2: serializeSalary(record2),
      delta: {
        base_delta,
        bonus_delta,
        stock_delta,
        tc_delta,
        experience_delta
      }
    });
  } catch (error) {
    console.error('Failed to compare salary records:', error);
    return NextResponse.json(
      { error: true, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
