'use client';

import { useState } from 'react';
import Link from 'next/link';

const LEVELS = ['L3', 'L4', 'L5', 'L6', 'L7', 'SDE_I', 'SDE_II', 'SDE_III', 'PRINCIPAL', 'STAFF', 'SENIOR_STAFF', 'DISTINGUISHED', 'FELLOW', 'IC3', 'IC4', 'IC5', 'IC6'];
const CURRENCIES = ['INR', 'USD', 'GBP', 'EUR', 'SGD', 'AUD', 'CAD', 'JPY'];
const SOURCES = ['SELF_REPORTED', 'RECRUITER_SHARED', 'OFFER_LETTER', 'CONTRIBUTOR', 'SCRAPED'];

const EXAMPLE_PAYLOAD = JSON.stringify({
  company: "Google",
  role: "Software Engineer",
  level: "L5",
  location: "Bengaluru",
  currency: "INR",
  experience_years: 5,
  base_salary: 3500000,
  bonus: 700000,
  stock: 1200000,
  source: "SELF_REPORTED",
  confidence_score: 0.9
}, null, 2);

const FIELDS = [
  { name: 'company', type: 'string', required: true, desc: 'Company name (auto-normalized and de-duped)' },
  { name: 'role', type: 'string', required: true, desc: 'Job title / role name' },
  { name: 'level', type: 'enum', required: true, desc: `One of: ${LEVELS.join(', ')}` },
  { name: 'location', type: 'string', required: true, desc: 'City or location of the role' },
  { name: 'currency', type: 'enum', required: true, desc: `One of: ${CURRENCIES.join(', ')}` },
  { name: 'experience_years', type: 'number', required: true, desc: 'Years of relevant experience (1–50)' },
  { name: 'base_salary', type: 'number', required: true, desc: 'Annual base salary in minor units (paise / cents)' },
  { name: 'bonus', type: 'number', required: false, desc: 'Annual bonus in minor units (optional)' },
  { name: 'stock', type: 'number', required: false, desc: 'Annual stock / RSU in minor units (optional)' },
  { name: 'source', type: 'enum', required: true, desc: `One of: ${SOURCES.join(', ')}` },
  { name: 'confidence_score', type: 'number', required: true, desc: 'A float between 0.0 and 1.0 indicating data confidence' },
];

const RESPONSE_201 = JSON.stringify({
  id: "uuid-here",
  company_id: "uuid-here",
  role: "Software Engineer",
  level: "L5",
  location: "Bengaluru",
  currency: "INR",
  experience_years: 5,
  base_salary: 3500000,
  bonus: 700000,
  stock: 1200000,
  total_compensation: 5400000,
  source: "SELF_REPORTED",
  confidence_score: 0.9,
  is_verified: false,
  submitted_at: "2026-06-04T10:00:00.000Z"
}, null, 2);

const RESPONSE_400 = JSON.stringify({ error: true, field: "level", message: "Level must be one of: L3, L4, L5..." }, null, 2);
const RESPONSE_409 = JSON.stringify({ error: true, message: "A similar salary record for this role and level was submitted within the last 48 hours." }, null, 2);

export default function IngestApiPage() {
  const [form, setForm] = useState({
    company: '', role: '', level: 'L5', location: '', currency: 'INR',
    experience_years: '', base_salary: '', bonus: '', stock: '',
    source: 'SELF_REPORTED', confidence_score: '0.9'
  });
  const [result, setResult] = useState<{ status: number; body: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'docs' | 'playground'>('docs');
  const [copiedPayload, setCopiedPayload] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const payload = {
        company: form.company,
        role: form.role,
        level: form.level,
        location: form.location,
        currency: form.currency,
        experience_years: Number(form.experience_years),
        base_salary: Number(form.base_salary),
        bonus: form.bonus ? Number(form.bonus) : undefined,
        stock: form.stock ? Number(form.stock) : undefined,
        source: form.source,
        confidence_score: Number(form.confidence_score),
      };
      const res = await fetch('/api/ingest-salary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      setResult({ status: res.status, body: JSON.stringify(body, null, 2) });
    } catch (err) {
      setResult({ status: 0, body: `Network error: ${err}` });
    }
    setLoading(false);
  };

  const copyPayload = () => {
    navigator.clipboard.writeText(EXAMPLE_PAYLOAD);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  const statusColor = (status: number) => {
    if (status === 201) return '#008A05';
    if (status === 409) return '#D97706';
    if (status >= 400) return '#EF4444';
    return '#6B7280';
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-10">
        <div className="flex items-center gap-2 text-sm text-[#717171] mb-4">
          <Link href="/" className="hover:text-[#FF5A5F] transition-colors">Home</Link>
          <span>›</span>
          <span className="text-[#222222] font-medium">Ingest API</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="inline-flex items-center rounded-md bg-[#FF5A5F]/10 px-3 py-1 text-xs font-bold text-[#FF5A5F] uppercase tracking-widest">
                POST
              </span>
              <code className="text-sm font-mono text-[#484848] bg-[#F2F2F2] px-3 py-1 rounded-lg">/api/ingest-salary</code>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#222222]">Ingest API Reference</h1>
            <p className="mt-2 text-[#484848] max-w-2xl">
              Submit structured salary data to TalentDash via REST. Supports scraper pipelines, recruiter integrations, and direct contributor submissions.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-xs text-[#717171] bg-white border border-[#EBEBEB] rounded-2xl p-4 shadow-sm min-w-[200px]">
            <div className="flex justify-between"><span>Auth required</span><span className="text-[#008A05] font-semibold">None</span></div>
            <div className="flex justify-between"><span>Rate limit</span><span className="font-semibold text-[#222222]">100 req/hr</span></div>
            <div className="flex justify-between"><span>Idempotency</span><span className="font-semibold text-[#222222]">48hr window</span></div>
            <div className="flex justify-between"><span>Response</span><span className="font-semibold text-[#222222]">JSON</span></div>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="mt-8 flex gap-1 bg-[#F2F2F2] rounded-xl p-1 w-fit">
          {(['docs', 'playground'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-lg text-sm font-semibold capitalize transition-all ${
                activeTab === tab
                  ? 'bg-white text-[#222222] shadow-sm'
                  : 'text-[#717171] hover:text-[#222222]'
              }`}
            >
              {tab === 'playground' ? '⚡ Playground' : '📄 Documentation'}
            </button>
          ))}
        </div>
      </div>

      {/* DOCS TAB */}
      {activeTab === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left: Reference */}
          <div className="lg:col-span-3 space-y-8">
            {/* Request Schema */}
            <div className="bg-white border border-[#EBEBEB] rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-[#EBEBEB] bg-[#F7F7F7]">
                <h2 className="font-bold text-[#222222]">Request Schema</h2>
                <p className="text-xs text-[#717171] mt-1">Content-Type: application/json</p>
              </div>
              <div className="divide-y divide-[#EBEBEB]">
                {FIELDS.map(f => (
                  <div key={f.name} className="px-6 py-4 flex flex-col sm:flex-row sm:items-start gap-2">
                    <div className="sm:w-52 shrink-0">
                      <code className="text-sm font-mono font-bold text-[#222222]">{f.name}</code>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-semibold text-[#717171] uppercase bg-[#F2F2F2] px-1.5 py-0.5 rounded">{f.type}</span>
                        {f.required
                          ? <span className="text-[10px] font-bold text-[#FF5A5F] uppercase">required</span>
                          : <span className="text-[10px] font-semibold text-[#717171] uppercase">optional</span>}
                      </div>
                    </div>
                    <p className="text-sm text-[#484848]">{f.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Validation Rules */}
            <div className="bg-white border border-[#EBEBEB] rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-[#EBEBEB] bg-[#F7F7F7]">
                <h2 className="font-bold text-[#222222]">Validation Rules</h2>
              </div>
              <ul className="divide-y divide-[#EBEBEB]">
                {[
                  ['Company name', 'Auto-normalized (lowercased, trimmed, aliased). Must be ≥ 2 chars after normalization.'],
                  ['experience_years', 'Must be between 1 and 50 (exclusive of 0, 51+).'],
                  ['base_salary', 'Must be a positive integer (paise/cents). Zero not allowed.'],
                  ['confidence_score', 'Float in [0.0, 1.0]. Values outside range rejected with 400.'],
                  ['level / currency / source', 'Must be exact enum values. Case-sensitive.'],
                  ['Duplicate guard', 'If same company + role + level + location was submitted within 48 hrs with ≤10% salary diff → 409.'],
                  ['total_compensation', 'Auto-computed on server: base + bonus + stock. Not accepted in request body.'],
                ].map(([rule, desc], i) => (
                  <li key={i} className="px-6 py-4 flex gap-4 items-start">
                    <span className="mt-0.5 text-[#FF5A5F] font-bold text-lg leading-none">·</span>
                    <div>
                      <span className="text-sm font-bold text-[#222222]">{rule}</span>
                      <p className="text-sm text-[#484848] mt-0.5">{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Response Codes */}
            <div className="bg-white border border-[#EBEBEB] rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-[#EBEBEB] bg-[#F7F7F7]">
                <h2 className="font-bold text-[#222222]">Response Codes</h2>
              </div>
              <div className="divide-y divide-[#EBEBEB]">
                {[
                  { code: 201, label: 'Created', color: '#008A05', desc: 'Salary record successfully ingested.' },
                  { code: 400, label: 'Bad Request', color: '#EF4444', desc: 'Validation failed. Response includes `field` and `message`.' },
                  { code: 409, label: 'Conflict', color: '#D97706', desc: 'Duplicate record blocked within the 48-hour deduplication window.' },
                  { code: 500, label: 'Server Error', color: '#6B7280', desc: 'Internal server error. Retry with exponential backoff.' },
                ].map(r => (
                  <div key={r.code} className="px-6 py-4 flex items-start gap-4">
                    <span className="shrink-0 font-mono font-bold text-sm px-2.5 py-1 rounded-lg" style={{ backgroundColor: `${r.color}18`, color: r.color }}>{r.code}</span>
                    <div>
                      <span className="text-sm font-bold text-[#222222]">{r.label}</span>
                      <p className="text-sm text-[#484848] mt-0.5">{r.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Code Examples */}
          <div className="lg:col-span-2 space-y-6">
            {/* Example Request */}
            <div className="bg-[#1A1A2E] rounded-2xl overflow-hidden shadow-lg">
              <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[#FF5A5F] font-bold">POST</span>
                  <span className="text-xs font-mono text-white/60">/api/ingest-salary</span>
                </div>
                <button
                  onClick={copyPayload}
                  className="text-xs text-white/50 hover:text-white transition-colors flex items-center gap-1.5"
                >
                  {copiedPayload ? '✓ Copied!' : 'Copy'}
                </button>
              </div>
              <pre className="px-5 py-4 text-xs text-[#A8D8A8] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
                {EXAMPLE_PAYLOAD}
              </pre>
            </div>

            {/* 201 Response */}
            <div className="bg-[#1A1A2E] rounded-2xl overflow-hidden shadow-lg">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-white/10">
                <span className="text-xs font-mono font-bold" style={{ color: '#008A05' }}>201 Created</span>
              </div>
              <pre className="px-5 py-4 text-xs text-[#A8D8A8] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
                {RESPONSE_201}
              </pre>
            </div>

            {/* 400 Response */}
            <div className="bg-[#1A1A2E] rounded-2xl overflow-hidden shadow-lg">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-white/10">
                <span className="text-xs font-mono font-bold text-[#EF4444]">400 Bad Request</span>
              </div>
              <pre className="px-5 py-4 text-xs text-[#F87171] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
                {RESPONSE_400}
              </pre>
            </div>

            {/* 409 Response */}
            <div className="bg-[#1A1A2E] rounded-2xl overflow-hidden shadow-lg">
              <div className="flex items-center gap-2 px-5 py-3 border-b border-white/10">
                <span className="text-xs font-mono font-bold text-[#D97706]">409 Conflict</span>
              </div>
              <pre className="px-5 py-4 text-xs text-[#FCD34D] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
                {RESPONSE_409}
              </pre>
            </div>

            {/* cURL Example */}
            <div className="bg-[#1A1A2E] rounded-2xl overflow-hidden shadow-lg">
              <div className="px-5 py-3 border-b border-white/10">
                <span className="text-xs font-mono text-white/60 font-bold">cURL</span>
              </div>
              <pre className="px-5 py-4 text-xs text-[#93C5FD] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">{`curl -X POST http://localhost:3000/api/ingest-salary \\
  -H "Content-Type: application/json" \\
  -d '{
    "company": "Google",
    "role": "Software Engineer",
    "level": "L5",
    "location": "Bengaluru",
    "currency": "INR",
    "experience_years": 5,
    "base_salary": 3500000,
    "source": "SELF_REPORTED",
    "confidence_score": 0.9
  }'`}</pre>
            </div>
          </div>
        </div>
      )}

      {/* PLAYGROUND TAB */}
      {activeTab === 'playground' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form */}
          <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 shadow-sm">
            <h2 className="text-lg font-bold text-[#222222] mb-6">Submit a Salary Record</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Company <span className="text-[#FF5A5F]">*</span></label>
                  <input
                    name="company" value={form.company} onChange={handleChange} required
                    placeholder="e.g. Google"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Role <span className="text-[#FF5A5F]">*</span></label>
                  <input
                    name="role" value={form.role} onChange={handleChange} required
                    placeholder="e.g. Software Engineer"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Level <span className="text-[#FF5A5F]">*</span></label>
                  <select
                    name="level" value={form.level} onChange={handleChange}
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  >
                    {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Currency <span className="text-[#FF5A5F]">*</span></label>
                  <select
                    name="currency" value={form.currency} onChange={handleChange}
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  >
                    {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Location <span className="text-[#FF5A5F]">*</span></label>
                  <input
                    name="location" value={form.location} onChange={handleChange} required
                    placeholder="e.g. Bengaluru"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Experience (yrs) <span className="text-[#FF5A5F]">*</span></label>
                  <input
                    name="experience_years" type="number" min="1" max="50" value={form.experience_years} onChange={handleChange} required
                    placeholder="e.g. 5"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Confidence Score <span className="text-[#FF5A5F]">*</span></label>
                  <input
                    name="confidence_score" type="number" step="0.01" min="0" max="1" value={form.confidence_score} onChange={handleChange} required
                    placeholder="0.0 – 1.0"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Base Salary (minor units) <span className="text-[#FF5A5F]">*</span></label>
                  <input
                    name="base_salary" type="number" min="1" value={form.base_salary} onChange={handleChange} required
                    placeholder="e.g. 3500000 (₹35 LPA)"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Bonus</label>
                  <input
                    name="bonus" type="number" min="0" value={form.bonus} onChange={handleChange}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Stock / RSU</label>
                  <input
                    name="stock" type="number" min="0" value={form.stock} onChange={handleChange}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[#484848] mb-1.5">Source <span className="text-[#FF5A5F]">*</span></label>
                  <select
                    name="source" value={form.source} onChange={handleChange}
                    className="w-full rounded-lg border border-[#EBEBEB] bg-[#F7F7F7] px-3 py-2.5 text-sm text-[#222222] focus:outline-none focus:border-[#FF5A5F] focus:bg-white transition-colors"
                  >
                    {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#FF5A5F] py-3 text-sm font-bold text-white shadow-md hover:bg-[#ff5a5f]/90 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              >
                {loading ? 'Submitting...' : '⚡ Submit via API'}
              </button>
            </form>
          </div>

          {/* Response Panel */}
          <div className="flex flex-col gap-6">
            <div className="bg-[#1A1A2E] rounded-2xl overflow-hidden shadow-lg flex-1">
              <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
                <span className="text-xs font-mono text-white/60 font-bold">Response</span>
                {result && (
                  <span
                    className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg"
                    style={{ backgroundColor: `${statusColor(result.status)}22`, color: statusColor(result.status) }}
                  >
                    {result.status === 0 ? 'Network Error' : `${result.status}`}
                  </span>
                )}
              </div>
              {result ? (
                <pre className="px-5 py-4 text-xs font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap" style={{ color: result.status === 201 ? '#A8D8A8' : result.status === 409 ? '#FCD34D' : '#F87171' }}>
                  {result.body}
                </pre>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center px-6">
                  <div className="text-4xl mb-3">⚡</div>
                  <p className="text-sm text-white/40">Fill in the form and hit &ldquo;Submit via API&rdquo; to see the live response here.</p>
                </div>
              )}
            </div>

            {/* Status Legend */}
            <div className="bg-white border border-[#EBEBEB] rounded-2xl p-5 shadow-sm">
              <h3 className="text-xs font-bold text-[#717171] uppercase tracking-widest mb-3">Status Guide</h3>
              <div className="space-y-2">
                {[
                  { code: 201, color: '#008A05', label: 'Record ingested successfully' },
                  { code: 400, color: '#EF4444', label: 'Validation error — check field + message' },
                  { code: 409, color: '#D97706', label: 'Duplicate blocked (48hr window)' },
                  { code: 500, color: '#6B7280', label: 'Server error — retry later' },
                ].map(s => (
                  <div key={s.code} className="flex items-center gap-3 text-sm">
                    <span className="font-mono font-bold text-xs px-2 py-0.5 rounded" style={{ color: s.color, backgroundColor: `${s.color}15` }}>{s.code}</span>
                    <span className="text-[#484848]">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
