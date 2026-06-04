'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { formatCurrencyString, convertAmount } from '@/lib/formatting';

interface ComparePageClientProps {
  allSalaries: any[];
}

export function ComparePageClient({ allSalaries }: ComparePageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get initial values from URL
  const s1Param = searchParams.get('s1') || '';
  const s2Param = searchParams.get('s2') || '';
  const c1Param = searchParams.get('c1') || '';

  // Select initial records
  const [s1, setS1] = useState(s1Param);
  const [s2, setS2] = useState(s2Param);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');

  // Pre-fill first slot if company slug c1 is passed from company page
  useEffect(() => {
    if (c1Param && !s1) {
      const match = allSalaries.find(s => s.company.slug === c1Param);
      if (match) {
        setS1(match.id);
        updateUrl(match.id, s2);
      }
    }
  }, [c1Param, allSalaries]);

  // Sync state with URL parameter changes
  useEffect(() => {
    setS1(s1Param);
    setS2(s2Param);
  }, [s1Param, s2Param]);

  const updateUrl = (id1: string, id2: string) => {
    const params = new URLSearchParams();
    if (id1) params.set('s1', id1);
    if (id2) params.set('s2', id2);
    router.replace(`/compare?${params.toString()}`);
  };

  const handleSelect1 = (id: string) => {
    setS1(id);
    updateUrl(id, s2);
  };

  const handleSelect2 = (id: string) => {
    setS2(id);
    updateUrl(s1, id);
  };

  // Find records in local dataset
  const record1 = allSalaries.find(x => x.id === s1);
  const record2 = allSalaries.find(x => x.id === s2);

  const getWinner = () => {
    if (!record1 || !record2) return null;
    const tc1 = convertAmount(record1.total_compensation, record1.currency, currency);
    const tc2 = convertAmount(record2.total_compensation, record2.currency, currency);
    if (tc1 > tc2) return 1;
    if (tc2 > tc1) return 2;
    return null;
  };

  const winner = getWinner();

  // Helper to format values for comparison table
  const renderRow = (
    label: string,
    val1: any,
    val2: any,
    isNumeric = false,
    fieldKey?: 'base_salary' | 'bonus' | 'stock' | 'total_compensation' | 'experience_years'
  ) => {
    let displayVal1 = val1;
    let displayVal2 = val2;
    let deltaStr = '';
    let deltaClass = '';

    if (isNumeric && fieldKey && record1 && record2) {
      const num1 = fieldKey === 'experience_years'
        ? record1.experience_years
        : convertAmount(record1[fieldKey], record1.currency, currency);
      
      const num2 = fieldKey === 'experience_years'
        ? record2.experience_years
        : convertAmount(record2[fieldKey], record2.currency, currency);

      const delta = num1 - num2;

      if (fieldKey === 'experience_years') {
        displayVal1 = `${num1} years`;
        displayVal2 = `${num2} years`;
        if (delta > 0) {
          deltaStr = `+${delta} yrs`;
          deltaClass = 'text-[#008A05]';
        } else if (delta < 0) {
          deltaStr = `${delta} yrs`;
          deltaClass = 'text-[#D93025]';
        } else {
          deltaStr = '—';
          deltaClass = 'text-[#717171]';
        }
      } else {
        displayVal1 = formatCurrencyString(num1, currency);
        displayVal2 = formatCurrencyString(num2, currency);

        if (delta > 0) {
          deltaStr = `+${formatCurrencyString(delta, currency)}`;
          deltaClass = 'text-[#008A05]'; // Success Green
        } else if (delta < 0) {
          deltaStr = `-${formatCurrencyString(Math.abs(delta), currency)}`;
          deltaClass = 'text-[#D93025]'; // Error Red
        } else {
          deltaStr = '—';
          deltaClass = 'text-[#717171]';
        }
      }
    }

    return (
      <tr key={label} className="hover:bg-[#F2F2F2]/50 transition-colors">
        <td className="px-6 py-4 font-bold text-[#484848] text-xs uppercase tracking-wider">{label}</td>
        <td className={`px-6 py-4 text-[#222222] font-semibold font-mono ${winner === 1 && fieldKey === 'total_compensation' ? 'text-[#0369A1] font-bold' : ''}`}>
          {displayVal1 || '—'}
        </td>
        <td className={`px-6 py-4 text-[#222222] font-semibold font-mono ${winner === 2 && fieldKey === 'total_compensation' ? 'text-[#0369A1] font-bold' : ''}`}>
          {displayVal2 || '—'}
        </td>
        <td className={`px-6 py-4 font-bold font-mono text-right ${deltaClass}`}>
          {deltaStr || '—'}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-8">
      {/* Dropdown selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm">
        {/* Selector 1 */}
        <div>
          <label className="block text-xs font-bold text-[#484848] uppercase tracking-wider mb-2">Package Slot 1</label>
          <select
            value={s1}
            onChange={(e) => handleSelect1(e.target.value)}
            className="w-full rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] px-4 py-3 text-sm text-[#222222] focus:bg-white focus:outline-none focus:border-[#FF5A5F] transition-all"
          >
            <option value="">Select a salary submission...</option>
            {allSalaries.map(x => (
              <option key={`s1-${x.id}`} value={x.id}>
                {x.company.name} • {x.role} ({x.level}) • {x.location} (TC: {formatCurrencyString(Number(x.total_compensation)/100, 'INR')})
              </option>
            ))}
          </select>
        </div>

        {/* Selector 2 */}
        <div>
          <label className="block text-xs font-bold text-[#484848] uppercase tracking-wider mb-2">Package Slot 2</label>
          <select
            value={s2}
            onChange={(e) => handleSelect2(e.target.value)}
            className="w-full rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] px-4 py-3 text-sm text-[#222222] focus:bg-white focus:outline-none focus:border-[#FF5A5F] transition-all"
          >
            <option value="">Select a salary submission...</option>
            {allSalaries.map(x => (
              <option key={`s2-${x.id}`} value={x.id}>
                {x.company.name} • {x.role} ({x.level}) • {x.location} (TC: {formatCurrencyString(Number(x.total_compensation)/100, 'INR')})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison results */}
      {record1 && record2 ? (
        <div className="bg-white border border-[#EBEBEB] rounded-2xl shadow-sm overflow-hidden">
          {/* Header block with winner chip */}
          <div className="px-6 py-4 border-b border-[#EBEBEB] bg-[#F7F7F7]/50 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#222222]">Comparison Matrix</h2>
              <p className="text-xs text-[#717171] mt-0.5">Side-by-side delta calculation between select packages.</p>
            </div>
            {/* Currency toggle for comparison */}
            <div className="flex bg-[#F2F2F2] rounded-xl p-1 shrink-0">
              {['INR', 'USD'].map(curr => (
                <button
                  key={curr}
                  onClick={() => setCurrency(curr as 'INR' | 'USD')}
                  className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    currency === curr
                      ? 'bg-white text-[#222222] shadow-sm'
                      : 'text-[#717171] hover:text-[#222222]'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#EBEBEB] text-left">
              <thead className="bg-[#F7F7F7] text-xs font-bold text-[#717171] uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4">Metric</th>
                  <th className="px-6 py-4 flex items-center gap-2">
                    Package 1
                    {winner === 1 && (
                      <span className="inline-flex items-center rounded-full bg-[#0369A1]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#0369A1] uppercase tracking-tight">
                        Higher TC
                      </span>
                    )}
                  </th>
                  <th className="px-6 py-4 flex items-center gap-2">
                    Package 2
                    {winner === 2 && (
                      <span className="inline-flex items-center rounded-full bg-[#0369A1]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#0369A1] uppercase tracking-tight">
                        Higher TC
                      </span>
                    )}
                  </th>
                  <th className="px-6 py-4 text-right">Delta (P1 - P2)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB] text-sm">
                {renderRow('Company', record1.company.name, record2.company.name)}
                {renderRow('Role', record1.role, record2.role)}
                {renderRow('Level', record1.level, record2.level)}
                {renderRow('Location', record1.location, record2.location)}
                {renderRow('Experience', null, null, true, 'experience_years')}
                {renderRow('Base Salary', null, null, true, 'base_salary')}
                {renderRow('Bonus', null, null, true, 'bonus')}
                {renderRow('Stock Options', null, null, true, 'stock')}
                {renderRow('Total Comp', null, null, true, 'total_compensation')}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#EBEBEB] rounded-2xl p-12 text-center shadow-sm">
          <div className="text-4xl mb-4">📊</div>
          <h3 className="text-base font-bold text-[#222222]">Select two records above to compare.</h3>
          <p className="text-sm text-[#717171] mt-1.5">You will get side-by-side details, numeric deltas, and standard mapping winners.</p>
        </div>
      )}
    </div>
  );
}
