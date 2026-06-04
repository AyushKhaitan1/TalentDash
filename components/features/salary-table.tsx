'use client';

import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useTransition } from 'react';
import { formatSalary } from '@/lib/formatting';

interface SalaryTableProps {
  salaries: any[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
  currency: 'INR' | 'USD';
  sort: string;
}

export function SalaryTable({
  salaries,
  totalCount,
  page,
  limit,
  totalPages,
  currency,
  sort
}: SalaryTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const handleSortChange = (columnKey: string) => {
    const params = new URLSearchParams(searchParams.toString());
    let newSort = 'total_comp_desc';
    
    if (columnKey === 'total_comp') {
      newSort = sort === 'total_comp_desc' ? 'total_comp_asc' : 'total_comp_desc';
    } else if (columnKey === 'date') {
      newSort = 'date_desc';
    }
    
    params.set('sort', newSort);
    router.push(`${pathname}?${params.toString()}`);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  const getLevelBadgeClass = (level: string) => {
    const lvl = level.toUpperCase();
    if (lvl === 'L3' || lvl === 'SDE_I' || lvl === 'IC3') {
      return 'bg-slate-100 text-slate-800 border border-slate-200';
    }
    if (lvl === 'L4' || lvl === 'SDE_II' || lvl === 'IC4') {
      return 'bg-blue-100 text-blue-800 border border-blue-200';
    }
    if (lvl === 'L5' || lvl === 'SDE_III' || lvl === 'IC5') {
      return 'bg-indigo-100 text-indigo-800 border border-indigo-200';
    }
    if (lvl === 'L6' || lvl === 'STAFF') {
      return 'bg-purple-100 text-purple-800 border border-purple-200';
    }
    if (lvl === 'PRINCIPAL') {
      return 'bg-[#1E3A8A]/10 text-[#1E3A8A] border border-[#1E3A8A]/20'; // Navy
    }
    return 'bg-gray-100 text-gray-800 border border-gray-200';
  };

  const startIdx = (page - 1) * limit + 1;
  const endIdx = Math.min(page * limit, totalCount);

  if (salaries.length === 0) {
    return (
      <div className="bg-white border border-[#EBEBEB] rounded-2xl p-12 text-center shadow-sm">
        <div className="text-4xl mb-4">🔍</div>
        <h3 className="text-base font-bold text-[#222222]">No records found for these filters.</h3>
        <p className="text-sm text-[#717171] mt-1.5">Try widening your search terms or clearing some selectors.</p>
        <Link
          href={pathname}
          className="inline-block mt-5 text-sm font-bold text-white bg-[#FF5A5F] px-6 py-2.5 rounded-full hover:bg-[#ff5a5f]/90 hover:scale-105 transition-all shadow-md"
        >
          Reset Filters
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#EBEBEB] rounded-2xl shadow-sm overflow-hidden">
      {/* Table Header Section */}
      <div className="px-6 py-4 border-b border-[#EBEBEB] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 bg-[#F7F7F7]/50">
        <div>
          <span className="text-xs font-bold text-[#717171] uppercase tracking-wider">Salary Data Stream</span>
          <span className="block text-sm text-[#484848] mt-0.5">
            Showing {startIdx}–{endIdx} of {totalCount} records
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleSortChange('date')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              sort === 'date_desc'
                ? 'bg-white border-[#FF5A5F] text-[#FF5A5F] shadow-sm'
                : 'bg-white border-[#EBEBEB] text-[#717171] hover:bg-[#F2F2F2]'
            }`}
          >
            Sort by Date
          </button>
        </div>
      </div>

      {/* Responsive Table wrapper */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#EBEBEB] text-left">
          <thead className="bg-[#F7F7F7] text-xs font-bold text-[#717171] uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4">Company</th>
              <th className="px-6 py-4 hidden sm:table-cell">Role</th>
              <th className="px-6 py-4">Level</th>
              <th className="px-6 py-4 hidden md:table-cell">Location</th>
              <th className="px-6 py-4 text-center hidden md:table-cell">Experience</th>
              <th className="px-6 py-4 text-right hidden lg:table-cell">Base Salary</th>
              <th className="px-6 py-4 text-right hidden lg:table-cell">Stock</th>
              <th className="px-6 py-4 text-right cursor-pointer hover:bg-[#F2F2F2] transition-colors" onClick={() => handleSortChange('total_comp')}>
                Total Comp {sort === 'total_comp_desc' ? '▼' : sort === 'total_comp_asc' ? '▲' : ''}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBEBEB] bg-white text-sm">
            {salaries.map((s) => {
              const baseStr = formatSalary(s.base_salary, s.currency, currency);
              const stockStr = Number(s.stock) > 0 ? formatSalary(s.stock, s.currency, currency) : '—';
              const tcStr = formatSalary(s.total_compensation, s.currency, currency);

              return (
                <tr key={s.id} className="hover:bg-[#F2F2F2]/50 transition-colors">
                  <td className="px-6 py-4">
                    <Link href={`/companies/${s.company.slug}`} className="font-bold text-[#222222] hover:text-[#FF5A5F] hover:underline block">
                      {s.company.name}
                    </Link>
                    <span className="text-xs text-[#717171] block sm:hidden font-medium mt-0.5">{s.role}</span>
                  </td>
                  <td className="px-6 py-4 text-[#484848] font-medium hidden sm:table-cell">{s.role}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tracking-tight ${getLevelBadgeClass(s.level)}`}>
                      {s.level}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-[#717171] hidden md:table-cell">{s.location}</td>
                  <td className="px-6 py-4 text-center text-[#484848] font-semibold hidden md:table-cell">{s.experience_years}y</td>
                  <td className="px-6 py-4 text-right font-mono text-[#484848] hidden lg:table-cell">{baseStr}</td>
                  <td className="px-6 py-4 text-right font-mono text-[#717171] hidden lg:table-cell">{stockStr}</td>
                  <td className="px-6 py-4 text-right">
                    <span className="text-base font-bold text-[#0369A1] font-mono">{tcStr}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-[#EBEBEB] flex items-center justify-between bg-[#F7F7F7]/30">
          <button
            onClick={() => handlePageChange(page - 1)}
            disabled={page === 1}
            className="rounded-full bg-white border border-[#EBEBEB] px-5 py-2 text-xs font-bold text-[#222222] hover:bg-[#F2F2F2] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            ← Previous
          </button>
          <span className="text-xs text-[#717171] font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => handlePageChange(page + 1)}
            disabled={page === totalPages}
            className="rounded-full bg-white border border-[#EBEBEB] px-5 py-2 text-xs font-bold text-[#222222] hover:bg-[#F2F2F2] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
