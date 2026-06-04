import { Level, Currency, Source } from '@prisma/client';
import { normalizeCompanyName, getSlug } from '../lib/normalisation';
import { prisma } from '../lib/db';
import { queryDbWithRetry } from '../lib/db-retry';

const companiesData = [
  { name: 'Google', industry: 'Tech', headquarters: 'Mountain View, CA', founded_year: 1998, headcount_range: '100,000+' },
  { name: 'Amazon', industry: 'E-commerce', headquarters: 'Seattle, WA', founded_year: 1994, headcount_range: '100,000+' },
  { name: 'Meta', industry: 'Tech', headquarters: 'Menlo Park, CA', founded_year: 2004, headcount_range: '50,000-100,000' },
  { name: 'Microsoft', industry: 'Tech', headquarters: 'Redmond, WA', founded_year: 175, headcount_range: '100,000+' },
  { name: 'Flipkart', industry: 'E-commerce', headquarters: 'Bengaluru, India', founded_year: 2007, headcount_range: '10,000-50,000' },
  { name: 'Meesho', industry: 'E-commerce', headquarters: 'Bengaluru, India', founded_year: 2015, headcount_range: '1,000-5,000' },
  { name: 'NVIDIA', industry: 'Semiconductors', headquarters: 'Santa Clara, CA', founded_year: 1993, headcount_range: '10,000-50,000' },
  { name: 'TCS', industry: 'Consulting', headquarters: 'Mumbai, India', founded_year: 1968, headcount_range: '100,000+' },
  { name: 'Infosys', industry: 'Consulting', headquarters: 'Bengaluru, India', founded_year: 1981, headcount_range: '100,000+' },
  { name: 'Wipro', industry: 'Consulting', headquarters: 'Bengaluru, India', founded_year: 1945, headcount_range: '100,000+' },
  { name: 'Razorpay', industry: 'Fintech', headquarters: 'Bengaluru, India', founded_year: 2014, headcount_range: '1,000-5,000' },
  { name: 'Zepto', industry: 'E-commerce', headquarters: 'Mumbai, India', founded_year: 2021, headcount_range: '1,000-5,000' }
];

const rawSalaries = [
  // Google USA
  { companyName: 'Google', role: 'Software Engineer', level: Level.L3, location: 'San Francisco', currency: Currency.USD, experience_years: 1, base: 14000000, bonus: 2000000, stock: 3500000, source: Source.CONTRIBUTOR },
  { companyName: 'google inc', role: 'Software Engineer', level: Level.L4, location: 'San Francisco', currency: Currency.USD, experience_years: 3, base: 17000000, bonus: 3000000, stock: 6500000, source: Source.CONTRIBUTOR },
  { companyName: 'GOOGLE', role: 'Software Engineer', level: Level.L5, location: 'San Francisco', currency: Currency.USD, experience_years: 6, base: 21000000, bonus: 4500000, stock: 12000000, source: Source.CONTRIBUTOR },
  { companyName: 'Google India Pvt Ltd', role: 'Software Engineer', level: Level.L6, location: 'San Francisco', currency: Currency.USD, experience_years: 10, base: 26000000, bonus: 6000000, stock: 25000000, source: Source.CONTRIBUTOR },
  { companyName: 'Google', role: 'Software Engineer', level: Level.PRINCIPAL, location: 'San Francisco', currency: Currency.USD, experience_years: 15, base: 38000000, bonus: 10000000, stock: 65000000, source: Source.CONTRIBUTOR }, // Principal Edge case

  // Google India
  { companyName: 'Google', role: 'Software Engineer', level: Level.L3, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 180000000, bonus: 20000000, stock: 30000000, source: Source.CONTRIBUTOR },
  { companyName: 'Google', role: 'Software Engineer', level: Level.L4, location: 'Bengaluru', currency: Currency.INR, experience_years: 4, base: 320000000, bonus: 40000000, stock: 60000000, source: Source.CONTRIBUTOR },
  { companyName: 'Google', role: 'Software Engineer', level: Level.L5, location: 'Hyderabad', currency: Currency.INR, experience_years: 8, base: 480000000, bonus: 60000000, stock: 120000000, source: Source.CONTRIBUTOR },
  { companyName: 'Google', role: 'Data Scientist', level: Level.L4, location: 'Bengaluru', currency: Currency.INR, experience_years: 5, base: 280000000, bonus: 30000000, stock: 40000000, source: Source.CONTRIBUTOR },
  { companyName: 'Google', role: 'Software Engineer', level: Level.L6, location: 'Bengaluru', currency: Currency.INR, experience_years: 11, base: 600000000, bonus: 80000000, stock: 150000000, source: Source.CONTRIBUTOR },

  // Amazon
  { companyName: 'Amazon', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 160000000, bonus: 35000000, stock: 15000000, source: Source.CONTRIBUTOR },
  { companyName: 'Amazon Web Services', role: 'Software Engineer', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 5, base: 340000000, bonus: 45000000, stock: 40000000, source: Source.CONTRIBUTOR },
  { companyName: 'Amazon', role: 'Software Engineer', level: Level.SDE_III, location: 'Bengaluru', currency: Currency.INR, experience_years: 9, base: 520000000, bonus: 70000000, stock: 110000000, source: Source.CONTRIBUTOR },
  { companyName: 'Amazon', role: 'Product Manager', level: Level.L5, location: 'Bengaluru', currency: Currency.INR, experience_years: 6, base: 280000000, bonus: 30000000, stock: 25000000, source: Source.CONTRIBUTOR },
  { companyName: 'Amazon', role: 'Software Engineer', level: Level.SDE_I, location: 'Seattle', currency: Currency.USD, experience_years: 1, base: 13000000, bonus: 2500000, stock: 2500000, source: Source.CONTRIBUTOR },
  { companyName: 'Amazon', role: 'Software Engineer', level: Level.SDE_II, location: 'Seattle', currency: Currency.USD, experience_years: 4, base: 16500000, bonus: 3000000, stock: 5500000, source: Source.CONTRIBUTOR },
  { companyName: 'Amazon', role: 'Software Engineer', level: Level.SDE_III, location: 'Seattle', currency: Currency.USD, experience_years: 9, base: 19000000, bonus: 3500000, stock: 9000000, source: Source.CONTRIBUTOR },

  // Meta
  { companyName: 'Meta', role: 'Software Engineer', level: Level.L3, location: 'London', currency: Currency.GBP, experience_years: 1, base: 8500000, bonus: 1000000, stock: 2000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meta', role: 'Software Engineer', level: Level.L4, location: 'London', currency: Currency.GBP, experience_years: 4, base: 11000000, bonus: 1500000, stock: 4500000, source: Source.CONTRIBUTOR },
  { companyName: 'Meta', role: 'Software Engineer', level: Level.L5, location: 'London', currency: Currency.GBP, experience_years: 7, base: 14000000, bonus: 2500000, stock: 8000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meta', role: 'Software Engineer', level: Level.L5, location: 'Menlo Park', currency: Currency.USD, experience_years: 6, base: 22000000, bonus: 4000000, stock: 15000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meta', role: 'Product Manager', level: Level.L6, location: 'Menlo Park', currency: Currency.USD, experience_years: 8, base: 25000000, bonus: 5000000, stock: 22000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meta', role: 'Software Engineer', level: Level.L4, location: 'Menlo Park', currency: Currency.USD, experience_years: 3, base: 18500000, bonus: 2500000, stock: 7500000, source: Source.CONTRIBUTOR },

  // Microsoft
  { companyName: 'Microsoft', role: 'Software Engineer', level: Level.SDE_I, location: 'Hyderabad', currency: Currency.INR, experience_years: 2, base: 150000000, bonus: 15000000, stock: 15000000, source: Source.CONTRIBUTOR },
  { companyName: 'Microsoft', role: 'Software Engineer', level: Level.SDE_II, location: 'Hyderabad', currency: Currency.INR, experience_years: 4, base: 280000000, bonus: 35000000, stock: 25000000, source: Source.CONTRIBUTOR },
  { companyName: 'Microsoft', role: 'Software Engineer', level: Level.SDE_III, location: 'Bengaluru', currency: Currency.INR, experience_years: 8, base: 440000000, bonus: 50000000, stock: 80000000, source: Source.CONTRIBUTOR },
  { companyName: 'Microsoft', role: 'Product Manager', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 5, base: 260000000, bonus: 30000000, stock: 20000000, source: Source.CONTRIBUTOR },
  { companyName: 'Microsoft', role: 'Software Engineer', level: Level.STAFF, location: 'Redmond', currency: Currency.USD, experience_years: 12, base: 25000000, bonus: 6000000, stock: 18000000, source: Source.CONTRIBUTOR },
  { companyName: 'Microsoft', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 145000000, bonus: 15000000, stock: 10000000, source: Source.CONTRIBUTOR },
  { companyName: 'Microsoft', role: 'Software Engineer', level: Level.SDE_III, location: 'Hyderabad', currency: Currency.INR, experience_years: 8, base: 450000000, bonus: 60000000, stock: 90000000, source: Source.CONTRIBUTOR },

  // Flipkart
  { companyName: 'Flipkart', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 150000000, bonus: 15000000, stock: 10000000, source: Source.CONTRIBUTOR },
  { companyName: 'Flipkart Internet Pvt Ltd', role: 'Software Engineer', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 5, base: 320000000, bonus: 40000000, stock: 35000000, source: Source.CONTRIBUTOR },
  { companyName: 'Flipkart', role: 'Software Engineer', level: Level.SDE_III, location: 'Bengaluru', currency: Currency.INR, experience_years: 9, base: 480000000, bonus: 60000000, stock: 70000000, source: Source.CONTRIBUTOR },
  { companyName: 'Flipkart', role: 'Product Manager', level: Level.SDE_III, location: 'Bengaluru', currency: Currency.INR, experience_years: 6, base: 380000000, bonus: 50000000, stock: 45000000, source: Source.CONTRIBUTOR },
  { companyName: 'Flipkart', role: 'Software Engineer', level: Level.SDE_II, location: 'Mumbai', currency: Currency.INR, experience_years: 4, base: 310000000, bonus: 35000000, stock: 25000000, source: Source.CONTRIBUTOR },
  { companyName: 'Flipkart', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 160000000, bonus: 20000000, stock: 12000000, source: Source.CONTRIBUTOR },

  // Meesho
  { companyName: 'Meesho', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 140000000, bonus: 15000000, stock: 5000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meesho', role: 'Software Engineer', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 4, base: 300000000, bonus: 30000000, stock: 20000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meesho', role: 'Software Engineer', level: Level.SDE_III, location: 'Bengaluru', currency: Currency.INR, experience_years: 8, base: 450000000, bonus: 50000000, stock: 50000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meesho', role: 'Product Manager', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 5, base: 320000000, bonus: 35000000, stock: 15000000, source: Source.CONTRIBUTOR },
  { companyName: 'Meesho', role: 'Software Engineer', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 4, base: 290000000, bonus: 30000000, stock: 18000000, source: Source.CONTRIBUTOR },

  // NVIDIA
  { companyName: 'NVIDIA', role: 'Software Engineer', level: Level.L3, location: 'Bengaluru', currency: Currency.INR, experience_years: 2, base: 190000000, bonus: 25000000, stock: 35000000, source: Source.CONTRIBUTOR },
  { companyName: 'NVIDIA', role: 'Hardware Engineer', level: Level.IC4, location: 'Bengaluru', currency: Currency.INR, experience_years: 7, base: 380000000, bonus: 45000000, stock: 80000000, source: Source.CONTRIBUTOR },
  { companyName: 'NVIDIA', role: 'Software Engineer', level: Level.IC5, location: 'Pune', currency: Currency.INR, experience_years: 9, base: 450000000, bonus: 55000000, stock: 110000000, source: Source.CONTRIBUTOR },
  { companyName: 'NVIDIA', role: 'Software Engineer', level: Level.STAFF, location: 'Santa Clara', currency: Currency.USD, experience_years: 10, base: 26000000, bonus: 5000000, stock: 28000000, source: Source.CONTRIBUTOR }, // Very High Equity Edge Case
  { companyName: 'NVIDIA', role: 'Software Engineer', level: Level.L3, location: 'Santa Clara', currency: Currency.USD, experience_years: 1, base: 13500000, bonus: 1500000, stock: 3000000, source: Source.CONTRIBUTOR },

  // TCS
  { companyName: 'TCS', role: 'Software Engineer', level: Level.SDE_I, location: 'Mumbai', currency: Currency.INR, experience_years: 1, base: 450000, bonus: 50000, stock: 0, source: Source.CONTRIBUTOR }, // Zero Stock Edge Case
  { companyName: 'Tata Consultancy Services', role: 'Software Engineer', level: Level.SDE_II, location: 'Mumbai', currency: Currency.INR, experience_years: 5, base: 900000, bonus: 100000, stock: 0, source: Source.CONTRIBUTOR },
  { companyName: 'TCS', role: 'Software Engineer', level: Level.SDE_III, location: 'Delhi', currency: Currency.INR, experience_years: 8, base: 1600000, bonus: 200000, stock: 0, source: Source.CONTRIBUTOR },
  { companyName: 'TCS', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 420000, bonus: 40000, stock: 0, source: Source.CONTRIBUTOR },

  // Infosys
  { companyName: 'Context-Aware Infosys BPO', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 400000, bonus: 40000, stock: 0, source: Source.CONTRIBUTOR },
  { companyName: 'Infosys', role: 'Software Engineer', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 4, base: 850000, bonus: 80000, stock: 0, source: Source.CONTRIBUTOR },
  { companyName: 'Infosys', role: 'Software Engineer', level: Level.SDE_III, location: 'Pune', currency: Currency.INR, experience_years: 9, base: 1700000, bonus: 150000, stock: 0, source: Source.CONTRIBUTOR },
  { companyName: 'Infosys', role: 'Software Engineer', level: Level.SDE_III, location: 'Bengaluru', currency: Currency.INR, experience_years: 8, base: 1800000, bonus: 180000, stock: 0, source: Source.CONTRIBUTOR },

  // Wipro
  { companyName: 'Wipro', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 380000, bonus: 30000, stock: 0, source: Source.CONTRIBUTOR },
  { companyName: 'Wipro Technologies', role: 'Software Engineer', level: Level.SDE_II, location: 'Hyderabad', currency: Currency.INR, experience_years: 4, base: 800000, bonus: 60000, stock: 0, source: Source.CONTRIBUTOR },
  { companyName: 'Wipro', role: 'Software Engineer', level: Level.SDE_I, location: 'Pune', currency: Currency.INR, experience_years: 2, base: 370000, bonus: 30000, stock: 0, source: Source.CONTRIBUTOR },

  // Razorpay
  { companyName: 'Razorpay', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 2, base: 220000000, bonus: 20000000, stock: 15000000, source: Source.CONTRIBUTOR },
  { companyName: 'Razorpay', role: 'Software Engineer', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 5, base: 360000000, bonus: 35000000, stock: 40000000, source: Source.CONTRIBUTOR },
  { companyName: 'Razorpay', role: 'Software Engineer', level: Level.SDE_III, location: 'Bengaluru', currency: Currency.INR, experience_years: 8, base: 500000000, bonus: 50000000, stock: 80000000, source: Source.CONTRIBUTOR },
  { companyName: 'Razorpay', role: 'Product Manager', level: Level.SDE_II, location: 'Bengaluru', currency: Currency.INR, experience_years: 4, base: 340000000, bonus: 30000000, stock: 30000000, source: Source.CONTRIBUTOR },
  { companyName: 'Razorpay', role: 'Software Engineer', level: Level.SDE_I, location: 'Bengaluru', currency: Currency.INR, experience_years: 1, base: 205000000, bonus: 20000000, stock: 10000000, source: Source.CONTRIBUTOR },

  // Zepto
  { companyName: 'Zepto', role: 'Software Engineer', level: Level.SDE_I, location: 'Mumbai', currency: Currency.INR, experience_years: 1, base: 210000000, bonus: 20000000, stock: 10000000, source: Source.CONTRIBUTOR },
  { companyName: 'Zepto', role: 'Software Engineer', level: Level.SDE_II, location: 'Mumbai', currency: Currency.INR, experience_years: 3, base: 330000000, bonus: 30000000, stock: 30000000, source: Source.CONTRIBUTOR },
  { companyName: 'Zepto', role: 'Software Engineer', level: Level.SDE_III, location: 'Mumbai', currency: Currency.INR, experience_years: 6, base: 490000000, bonus: 50000000, stock: 60000000, source: Source.CONTRIBUTOR },
  { companyName: 'Zepto', role: 'Software Engineer', level: Level.SDE_I, location: 'Mumbai', currency: Currency.INR, experience_years: 1, base: 200000000, bonus: 18000000, stock: 10000000, source: Source.CONTRIBUTOR },

  // Zero Bonus Edge Case
  { companyName: 'Google', role: 'Software Engineer', level: Level.L4, location: 'Bengaluru', currency: Currency.INR, experience_years: 3, base: 300000000, bonus: 0, stock: 50000000, source: Source.CONTRIBUTOR }
];

async function main() {
  console.log('Cleaning existing data...');
  await queryDbWithRetry(() => prisma.salary.deleteMany({}));
  await queryDbWithRetry(() => prisma.company.deleteMany({}));

  console.log('Seeding companies...');
  const companySlugToRecord: { [slug: string]: any } = {};

  for (const c of companiesData) {
    const norm = normalizeCompanyName(c.name);
    const slug = getSlug(norm);
    const record = await queryDbWithRetry(() => prisma.company.create({
      data: {
        name: c.name,
        slug,
        normalized_name: norm,
        industry: c.industry,
        headquarters: c.headquarters,
        founded_year: c.founded_year,
        headcount_range: c.headcount_range
      }
    }));
    companySlugToRecord[slug] = record;
  }

  console.log('Seeding salaries...');
  for (const s of rawSalaries) {
    const normName = normalizeCompanyName(s.companyName);
    const slug = getSlug(normName);
    let compRecord = companySlugToRecord[slug];

    if (!compRecord) {
      // Fallback create company
      const dispName = s.companyName.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      compRecord = await queryDbWithRetry(() => prisma.company.create({
        data: {
          name: dispName,
          slug,
          normalized_name: normName,
          industry: 'Tech',
          headquarters: 'Bengaluru, India'
        }
      }));
      companySlugToRecord[slug] = compRecord;
    }

    // Recompute total_compensation server-side
    const baseVal = BigInt(s.base);
    const bonusVal = BigInt(s.bonus);
    const stockVal = BigInt(s.stock);
    const totalComp = baseVal + bonusVal + stockVal;

    await queryDbWithRetry(() => prisma.salary.create({
      data: {
        company_id: compRecord.id,
        role: s.role,
        level: s.level,
        location: s.location,
        currency: s.currency,
        experience_years: s.experience_years,
        base_salary: baseVal,
        bonus: bonusVal,
        stock: stockVal,
        total_compensation: totalComp,
        source: s.source,
        confidence_score: 0.95,
        is_verified: true
      }
    }));
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
