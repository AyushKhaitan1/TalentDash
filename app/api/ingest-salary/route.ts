/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { Level, Currency, Source } from '@prisma/client';
import { prisma } from '@/lib/db';
import { queryDbWithRetry } from '@/lib/db-retry';
import { normalizeCompanyName, getSlug } from '@/lib/normalisation';

// Helper to serialize BigInt fields to numbers in API responses
function serializeRecord(record: any) {
  if (!record) return record;
  return {
    ...record,
    base_salary: typeof record.base_salary === 'bigint' ? Number(record.base_salary) : record.base_salary,
    bonus: typeof record.bonus === 'bigint' ? Number(record.bonus) : record.bonus,
    stock: typeof record.stock === 'bigint' ? Number(record.stock) : record.stock,
    total_compensation: typeof record.total_compensation === 'bigint' ? Number(record.total_compensation) : record.total_compensation,
  };
}

export async function POST(request: Request) {
  try {
    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: true, message: 'Invalid JSON body' },
        { status: 400 }
      );
    }

    const {
      company,
      role,
      level,
      location,
      currency,
      experience_years,
      base_salary,
      bonus,
      stock,
      source,
      confidence_score,
    } = body;

    // 1. Validation Pipeline: Check required fields present
    const requiredFields = ['company', 'role', 'level', 'location', 'currency', 'experience_years', 'base_salary', 'source', 'confidence_score'];
    for (const field of requiredFields) {
      if (body[field] === undefined || body[field] === null) {
        return NextResponse.json(
          { error: true, field, message: `Field '${field}' is required.` },
          { status: 400 }
        );
      }
    }

    // 2. Validation Pipeline: Check types correct
    if (typeof company !== 'string') return NextResponse.json({ error: true, field: 'company', message: 'Company must be a string' }, { status: 400 });
    if (typeof role !== 'string') return NextResponse.json({ error: true, field: 'role', message: 'Role must be a string' }, { status: 400 });
    if (typeof location !== 'string') return NextResponse.json({ error: true, field: 'location', message: 'Location must be a string' }, { status: 400 });
    if (typeof experience_years !== 'number') return NextResponse.json({ error: true, field: 'experience_years', message: 'Experience years must be a number' }, { status: 400 });
    if (typeof base_salary !== 'number' && typeof base_salary !== 'string') {
      return NextResponse.json({ error: true, field: 'base_salary', message: 'Base salary must be a number or numeric string' }, { status: 400 });
    }
    if (bonus !== undefined && typeof bonus !== 'number' && typeof bonus !== 'string') {
      return NextResponse.json({ error: true, field: 'bonus', message: 'Bonus must be a number or numeric string' }, { status: 400 });
    }
    if (stock !== undefined && typeof stock !== 'number' && typeof stock !== 'string') {
      return NextResponse.json({ error: true, field: 'stock', message: 'Stock must be a number or numeric string' }, { status: 400 });
    }
    if (typeof confidence_score !== 'number') return NextResponse.json({ error: true, field: 'confidence_score', message: 'Confidence score must be a number' }, { status: 400 });

    // 3. Validation Pipeline: Check level is valid enum value
    if (!Object.values(Level).includes(level as Level)) {
      return NextResponse.json(
        { error: true, field: 'level', message: `Level must be one of: ${Object.values(Level).join(', ')}` },
        { status: 400 }
      );
    }

    // 4. Validation Pipeline: Check currency is valid enum value
    if (!Object.values(Currency).includes(currency as Currency)) {
      return NextResponse.json(
        { error: true, field: 'currency', message: `Currency must be one of: ${Object.values(Currency).join(', ')}` },
        { status: 400 }
      );
    }

    // 5. Validation Pipeline: Check source is valid enum value
    if (!Object.values(Source).includes(source as Source)) {
      return NextResponse.json(
        { error: true, field: 'source', message: `Source must be one of: ${Object.values(Source).join(', ')}` },
        { status: 400 }
      );
    }

    // 6. Validation Pipeline: Check experience_years > 0 and < 51
    if (experience_years <= 0 || experience_years >= 51) {
      return NextResponse.json(
        { error: true, field: 'experience_years', message: 'Experience years must be greater than 0 and less than 51.' },
        { status: 400 }
      );
    }

    // 7. Validation Pipeline: Check base_salary > 0
    const baseVal = BigInt(base_salary);
    if (baseVal <= 0n) {
      return NextResponse.json(
        { error: true, field: 'base_salary', message: 'Base salary must be greater than 0.' },
        { status: 400 }
      );
    }

    // 8. Validation Pipeline: Check confidence_score between 0.0 and 1.0
    if (confidence_score < 0.0 || confidence_score > 1.0) {
      return NextResponse.json(
        { error: true, field: 'confidence_score', message: 'Confidence score must be between 0.0 and 1.0.' },
        { status: 400 }
      );
    }

    // 9. Normalisation Pipeline: Company name
    const normalizedName = normalizeCompanyName(company);
    const slug = getSlug(normalizedName);

    if (normalizedName.length < 2) {
      return NextResponse.json(
        { error: true, field: 'company', message: 'Company name must be at least 2 characters after normalisation.' },
        { status: 400 }
      );
    }

    // Find or create Company record
    let companyRecord = await queryDbWithRetry(() => prisma.company.findUnique({
      where: { slug }
    }));

    if (!companyRecord) {
      // capitalised formatting as lookup fallback
      const displayName = normalizedName.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      companyRecord = await queryDbWithRetry(() => prisma.company.create({
        data: {
          name: displayName,
          slug,
          normalized_name: normalizedName,
          industry: "Tech", // Defaults
          headquarters: "Bengaluru, India"
        }
      }));
    }

    // 10. Recompute total_compensation = base_salary + (bonus ?? 0) + (stock ?? 0)
    const bonusVal = bonus ? BigInt(bonus) : 0n;
    const stockVal = stock ? BigInt(stock) : 0n;
    const totalCompVal = baseVal + bonusVal + stockVal;

    // 11. Duplicate Check: Within last 48 hours
    const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const existing = await queryDbWithRetry(() => prisma.salary.findFirst({
      where: {
        company_id: companyRecord!.id,
        role: { equals: role, mode: 'insensitive' },
        level: level as Level,
        location: { equals: location, mode: 'insensitive' },
        submitted_at: { gte: fortyEightHoursAgo }
      }
    }));

    if (existing) {
      // Check if base salary is within 10%
      const existingBase = Number(existing.base_salary);
      const newBase = Number(baseVal);
      const diffPercent = Math.abs(existingBase - newBase) / existingBase;
      if (diffPercent <= 0.10) {
        return NextResponse.json(
          { error: true, message: 'A similar salary record for this role and level was submitted within the last 48 hours. Submitting duplicate records is blocked.' },
          { status: 409 }
        );
      }
    }

    // 12. Insert record
    const createdSalary = await queryDbWithRetry(() => prisma.salary.create({
      data: {
        company_id: companyRecord!.id,
        role,
        level: level as Level,
        location,
        currency: currency as Currency,
        experience_years,
        base_salary: baseVal,
        bonus: bonusVal,
        stock: stockVal,
        total_compensation: totalCompVal,
        source: source as Source,
        confidence_score: confidence_score,
        is_verified: true // Let's set to true so seeded/submitted data immediately updates dashboards
      }
    }));

    return NextResponse.json(
      serializeRecord(createdSalary),
      { status: 201 }
    );
  } catch (error) {
    console.error('Ingestion failed with error:', error);
    return NextResponse.json(
      { error: true, message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
