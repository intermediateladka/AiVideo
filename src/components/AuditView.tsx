import React, { useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AUDIT_FILES, AUDIT_ISSUES } from '../studio/auditData';
import { AuditFileEntry } from '../studio/types';

type FilterCat = 'all' | AuditFileEntry['category'];

const FILTER_LABELS: Array<{ id: FilterCat; label: string }> = [
  { id: 'all', label: 'All Files' },
  { id: 'core', label: 'Core' },
  { id: 'cartoon', label: 'Cartoon Series' },
  { id: 'voice', label: 'Voice & Audio' },
  { id: 'music', label: 'Music Videos' },
  { id: 'data', label: 'Cue Data' },
];

export const AuditView: React.FC = () => {
  const [filter, setFilter] = useState<FilterCat>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const issues = AUDIT_FILES.filter((f) => f.status === 'issue').length;
    const warnings = AUDIT_FILES.filter((f) => f.status === 'warning').length;
    const ok = AUDIT_FILES.filter((f) => f.status === 'ok').length;
    return { total: AUDIT_FILES.length, issues, warnings, ok };
  }, []);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AUDIT_FILES.filter((f) => {
      if (filter !== 'all' && f.category !== filter) return false;
      if (!q) return true;
      return (
        f.originalName.toLowerCase().includes(q) ||
        f.role.toLowerCase().includes(q) ||
        f.notes.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="border-b border-[#E2E6EC] pb-5">
        <h1 className="font-display text-2xl font-bold text-[#111827] tracking-tight">
          Attached Files Audit
        </h1>
        <p className="text-sm text-[#475569] mt-1">
          Full code check of your 43 uploaded Python and cue files — issues found and how the new setup resolves each one.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6EC] rounded-lg px-4 py-3.5">
          <p className="text-xs text-[#64748B]">Files Checked</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#111827] mt-1">{counts.total}</p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-lg px-4 py-3.5">
          <p className="text-xs text-[#64748B]">Blocking Issues</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#C83E2B] mt-1">{counts.issues}</p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-lg px-4 py-3.5">
          <p className="text-xs text-[#64748B]">Warnings</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#B45309] mt-1">{counts.warnings}</p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-lg px-4 py-3.5">
          <p className="text-xs text-[#64748B]">Clean Modules</p>
          <p className="font-mono-tabular text-2xl font-semibold text-[#15803D] mt-1">{counts.ok}</p>
        </div>
      </div>

      {/* Key Bugs & Fixes */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#111827]">Key Problems Found & Fixed</h2>
        <div className="bg-white border border-[#E2E6EC] rounded-lg divide-y divide-[#EEF1F5]">
          {AUDIT_ISSUES.map((issue) => (
            <div key={issue.id} className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  {issue.severity === 'high' ? (
                    <span className="inline-flex items-center gap-1 text-[#C83E2B]">
                      <AlertCircle className="w-3.5 h-3.5" /> High
                    </span>
                  ) : issue.severity === 'medium' ? (
                    <span className="inline-flex items-center gap-1 text-[#B45309]">
                      <AlertTriangle className="w-3.5 h-3.5" /> Medium
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#475569]">
                      <AlertTriangle className="w-3.5 h-3.5" /> Low
                    </span>
                  )}
                  <span className="text-[#CBD5E1]">·</span>
                  <span className="font-mono text-[#64748B] font-normal">
                    {issue.files.join(', ')}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#111827]">{issue.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{issue.impact}</p>
              </div>
              <div className="lg:border-l lg:border-[#EEF1F5] lg:pl-4">
                <p className="text-xs font-semibold text-[#15803D] mb-1">Fix in new setup</p>
                <p className="text-xs text-[#334155] leading-relaxed">{issue.fix}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Complete 43-file Table */}
      <section className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 bg-[#EAECEF] p-1 rounded-lg">
            {FILTER_LABELS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === cat.id
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#475569] hover:text-[#111827]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by filename or note..."
            aria-label="Filter attached files"
            className="h-9 px-3 text-xs bg-white border border-[#CBD5E1] rounded-md w-full md:w-64"
          />
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F8FAFC] text-[#475569]">
                <th className="py-2.5 px-4 font-semibold">Module</th>
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold">Role</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold">Audit Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5]">
              {filteredFiles.map((file) => (
                <tr key={file.filename} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4 font-mono font-medium text-[#111827] whitespace-nowrap">
                    {file.originalName}
                  </td>
                  <td className="py-2.5 px-4 text-[#64748B] capitalize whitespace-nowrap">
                    {file.category}
                  </td>
                  <td className="py-2.5 px-4 text-[#334155]">{file.role}</td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    {file.status === 'issue' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-[#C83E2B]">
                        <AlertCircle className="w-3.5 h-3.5" /> Issue
                      </span>
                    ) : file.status === 'warning' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                        <AlertTriangle className="w-3.5 h-3.5" /> Warning
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> OK
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-[#64748B]">{file.notes}</td>
                </tr>
              ))}
              {filteredFiles.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#64748B]">
                    No files match "{query}".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
