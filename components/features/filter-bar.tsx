'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useState, useEffect, useTransition } from 'react';

interface FilterBarProps {
  initialCompany: string;
  initialRole: string;
  initialLevels: string[];
  initialLocation: string;
  initialCurrency: string;
  allRoles: string[];
  allLocations: string[];
}

const LEVELS = ['L3', 'L4', 'L5', 'L6', 'SDE_I', 'SDE_II', 'SDE_III', 'STAFF', 'PRINCIPAL', 'IC4', 'IC5'];

export function FilterBar({
  initialCompany,
  initialRole,
  initialLevels,
  initialLocation,
  initialCurrency,
  allRoles,
  allLocations
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local state for debounced company input
  const [companyInput, setCompanyInput] = useState(initialCompany);

  // Sync other inputs directly
  const [role, setRole] = useState(initialRole);
  const [selectedLevels, setSelectedLevels] = useState<string[]>(initialLevels);
  const [location, setLocation] = useState(initialLocation);
  const [currency, setCurrency] = useState(initialCurrency);

  // Debounce company input (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      updateUrl({ company: companyInput });
    }, 300);
    return () => clearTimeout(handler);
  }, [companyInput]);

  const updateUrl = (updates: Record<string, any>) => {
    const params = new URLSearchParams(searchParams.toString());
    
    // Clear page on filter change
    params.delete('page');

    const nextValues = {
      company: companyInput,
      role,
      level: selectedLevels,
      location,
      currency,
      ...updates
    };

    // Apply company
    if (nextValues.company) {
      params.set('company', nextValues.company);
    } else {
      params.delete('company');
    }

    // Apply role
    if (nextValues.role) {
      params.set('role', nextValues.role);
    } else {
      params.delete('role');
    }

    // Apply levels
    params.delete('level');
    if (Array.isArray(nextValues.level)) {
      nextValues.level.forEach((lvl: string) => params.append('level', lvl));
    } else if (nextValues.level) {
      params.set('level', nextValues.level);
    }

    // Apply location
    if (nextValues.location) {
      params.set('location', nextValues.location);
    } else {
      params.delete('location');
    }

    // Apply currency
    if (nextValues.currency) {
      params.set('currency', nextValues.currency);
    } else {
      params.delete('currency');
    }

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleLevelChange = (lvl: string) => {
    let nextLevels: string[];
    if (selectedLevels.includes(lvl)) {
      nextLevels = selectedLevels.filter(x => x !== lvl);
    } else {
      nextLevels = [...selectedLevels, lvl];
    }
    setSelectedLevels(nextLevels);
    updateUrl({ level: nextLevels });
  };

  const handleClearAll = () => {
    setCompanyInput('');
    setRole('');
    setSelectedLevels([]);
    setLocation('');
    setCurrency('INR');
    startTransition(() => {
      router.push(pathname);
    });
  };

  return (
    <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm mb-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-[#EBEBEB]">
        <div>
          <h2 className="text-lg font-bold text-[#222222]">Salary Filter Engine</h2>
          <p className="text-xs text-[#717171] mt-0.5">Narrow down using standard level-aware query mappings.</p>
        </div>
        <button
          onClick={handleClearAll}
          className="text-xs font-bold text-[#FF5A5F] hover:underline"
        >
          Reset All Filters
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Company Search */}
        <div>
          <label className="block text-xs font-bold text-[#484848] uppercase tracking-wider mb-2">Company</label>
          <div className="relative">
            <input
              type="text"
              value={companyInput}
              onChange={(e) => setCompanyInput(e.target.value)}
              placeholder="Search companies..."
              className="w-full rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] px-4 py-2.5 text-sm text-[#222222] placeholder-[#717171] focus:bg-white focus:outline-none focus:border-[#FF5A5F] transition-all"
            />
            {isPending && (
              <span className="absolute right-3 top-3 text-[10px] text-[#717171] animate-pulse">Syncing...</span>
            )}
          </div>
        </div>

        {/* Role Dropdown */}
        <div>
          <label className="block text-xs font-bold text-[#484848] uppercase tracking-wider mb-2">Role</label>
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              updateUrl({ role: e.target.value });
            }}
            className="w-full rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] px-4 py-2.5 text-sm text-[#222222] focus:bg-white focus:outline-none focus:border-[#FF5A5F] transition-all"
          >
            <option value="">All Roles</option>
            {allRoles.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        {/* Location Dropdown */}
        <div>
          <label className="block text-xs font-bold text-[#484848] uppercase tracking-wider mb-2">Location</label>
          <select
            value={location}
            onChange={(e) => {
              setLocation(e.target.value);
              updateUrl({ location: e.target.value });
            }}
            className="w-full rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] px-4 py-2.5 text-sm text-[#222222] focus:bg-white focus:outline-none focus:border-[#FF5A5F] transition-all"
          >
            <option value="">All Locations</option>
            {allLocations.map(loc => (
              <option key={loc} value={loc}>{loc}</option>
            ))}
          </select>
        </div>

        {/* Currency Toggle */}
        <div>
          <label className="block text-xs font-bold text-[#484848] uppercase tracking-wider mb-2">Display Currency</label>
          <div className="flex bg-[#F2F2F2] rounded-xl p-1 w-full justify-between">
            {['INR', 'USD'].map(curr => (
              <button
                key={curr}
                type="button"
                onClick={() => {
                  setCurrency(curr);
                  updateUrl({ currency: curr });
                }}
                className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all ${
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
      </div>

      {/* Level Multi-select checkboxes */}
      <div>
        <label className="block text-xs font-bold text-[#484848] uppercase tracking-wider mb-2.5">Standardized Tiers</label>
        <div className="flex flex-wrap gap-3">
          {LEVELS.map(lvl => {
            const isChecked = selectedLevels.includes(lvl);
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => handleLevelChange(lvl)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  isChecked
                    ? 'bg-[#FF5A5F] text-white border-transparent shadow-sm'
                    : 'bg-white text-[#484848] border-[#EBEBEB] hover:bg-[#F2F2F2]'
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
