import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { FileCheck2, Clock, ShieldCheck, Search, RefreshCw, Lock } from 'lucide-react';

export function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  async function fetchLogs() {
    setLoading(true);
    try {
      const res = await api.get('/analytics/audit-logs');
      setLogs(res.data);
    } catch (err) {
      console.error('Failed to load audit trail:', err);
    } finally {
      setLoading(false);
    }
  }

  const filteredLogs = logs.filter((log) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      log.action?.toLowerCase().includes(term) ||
      log.entity_type?.toLowerCase().includes(term) ||
      log.user_name?.toLowerCase().includes(term) ||
      log.details?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Governance & Institutional Audit Trail</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-600" />
              <span>Undeletable Space Enforced</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Statutory immutable compliance record of all task assignments, performance milestone logs, staff registrations, and administrative changes.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Audit Trail</span>
        </button>
      </div>

      {/* Undeletable Space Guarantee Notice */}
      <div className="p-3.5 rounded-xl bg-slate-900 text-white border border-slate-800 flex items-center justify-between text-xs shadow-sm">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <span className="font-bold text-slate-100">Immutable Storage Policy:</span>{' '}
            <span className="text-slate-300">
              Database trigger <code className="text-emerald-300 font-mono text-[11px]">trg_audit_logs_immutable</code> permanently blocks all DELETE and UPDATE statements.
            </span>
          </div>
        </div>
        <span className="hidden md:inline-block text-[10px] text-slate-400 font-mono">
          Statutory Verification: DG • Chairman • Internal Auditor
        </span>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Filter audit trail by action keyword, actor, or entity details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-sky-500"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Executive / Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity Type</th>
                <th className="py-3 px-4">Audit Payload & Event Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {filteredLogs.map((log) => {
                let parsedDetails = log.details;
                try {
                  parsedDetails = JSON.stringify(JSON.parse(log.details), null, 1);
                } catch (e) {
                  // Keep as string
                }

                return (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap text-[11px]">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <div className="font-bold text-slate-900">{log.user_name || 'System / DG'}</div>
                      <div className="text-[10px] text-slate-400">{log.user_designation || 'Institutional Engine'}</div>
                    </td>
                    <td className="py-3 px-4 font-bold text-sky-800 whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-semibold">
                        {log.entity_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-md truncate text-[11px]">
                      {parsedDetails}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
