import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import {
  FileText,
  Printer,
  Download,
  Shield,
  Building,
  User,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Lock,
  ChevronRight,
  Sparkles,
  BarChart3,
  Award,
  Layers,
  FileCheck2
} from 'lucide-react';

export function ReportCenter() {
  const { currentUser, isSuperAdmin, isChairman, isExecutiveDirector, isDeptHead } = useAuth();

  const isDGOrChair = isSuperAdmin || isChairman || (currentUser?.rank_level >= 9);

  const [reportType, setReportType] = useState(isDGOrChair ? 'institutional' : 'individual');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Selector filters
  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState(currentUser?.department_id || '');
  const [subordinates, setSubordinates] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(currentUser?.id || '');

  useEffect(() => {
    fetchPrerequisites();
  }, []);

  useEffect(() => {
    generateReport();
  }, [reportType, selectedDeptId, selectedUserId]);

  async function fetchPrerequisites() {
    try {
      const [dRes, sRes] = await Promise.all([
        api.get('/departments'),
        api.get('/tasks/assignable-subordinates').catch(() => ({ data: [] }))
      ]);
      setDepartments(dRes.data);
      setSubordinates(sRes.data);

      if (!selectedDeptId && dRes.data.length > 0) {
        setSelectedDeptId(currentUser?.department_id || dRes.data[0].id);
      }
    } catch (err) {
      console.error('Error loading report dependencies:', err);
    }
  }

  async function generateReport() {
    setLoading(true);
    setError(null);
    try {
      if (reportType === 'institutional') {
        const res = await api.get('/reports/institutional');
        setReportData(res.data);
      } else if (reportType === 'department') {
        const targetDeptId = selectedDeptId || currentUser?.department_id || departments[0]?.id;
        const res = await api.get(`/reports/department/${targetDeptId}`);
        setReportData(res.data);
      } else if (reportType === 'individual') {
        const targetUserId = selectedUserId || currentUser?.id;
        const res = await api.get(`/reports/officer/${targetUserId}`);
        setReportData(res.data);
      }
    } catch (err) {
      setError(err.message || 'Unable to generate report.');
      setReportData(null);
    } finally {
      setLoading(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-6">
      {/* Screen-Only Control Header */}
      <div className="print:hidden space-y-4">
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-400/30">
                  Official Reporting Engine
                </span>
                <span className="text-xs text-slate-400">• Formal PDF & Executive Dashboard</span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">
                SLITA Governance & Progress Report Center
              </h1>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                Generate formal institutional summaries, departmental cadre reviews, or individual officer performance statements with strict hierarchy guardrails.
              </p>
            </div>

            <button
              onClick={handlePrint}
              disabled={loading || !reportData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-600/30 transition-all cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save Formal PDF</span>
            </button>
          </div>
        </div>

        {/* Report Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex gap-2">
            {isDGOrChair && (
              <button
                onClick={() => setReportType('institutional')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  reportType === 'institutional'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Executive Master Report (DG & Chairman)</span>
              </button>
            )}

            {(isDeptHead || isExecutiveDirector || isDGOrChair) && (
              <button
                onClick={() => setReportType('department')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  reportType === 'department'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Building className="w-3.5 h-3.5" />
                <span>Departmental Progress Report</span>
              </button>
            )}

            <button
              onClick={() => setReportType('individual')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                reportType === 'individual'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Individual Performance Card</span>
            </button>
          </div>

          {/* Conditional Filters */}
          <div className="flex items-center gap-3">
            {reportType === 'department' && isDGOrChair && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Department:</span>
                <select
                  value={selectedDeptId}
                  onChange={(e) => setSelectedDeptId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 text-slate-800 bg-white"
                >
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {reportType === 'individual' && subordinates.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-medium">Subject Officer:</span>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 text-slate-800 bg-white"
                >
                  <option value={currentUser.id}>Myself ({currentUser.full_name})</option>
                  {subordinates.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.designation})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hierarchy Guardrail Alert if access rejected */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
          <div>
            <strong className="block font-bold">Access Restricted by Hierarchy Guardrail</strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      {loading && (
        <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
          <RefreshCw className="w-8 h-8 text-sky-600 animate-spin mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-600">
            Compiling SLITA verified institutional dataset & digital credentials...
          </p>
        </div>
      )}

      {/* ============================================================== */}
      {/* FORMAL REPORT DOCUMENT (Formatted for both screen & physical print) */}
      {/* ============================================================== */}
      {!loading && reportData && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 md:p-12 shadow-sm print:shadow-none print:border-none print:p-0 max-w-5xl mx-auto space-y-8 text-slate-900">
          {/* Institutional Letterhead */}
          <div className="border-b-2 border-slate-900 pb-6 text-center space-y-1">
            <div className="flex justify-center items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-black text-xl flex items-center justify-center">
                S
              </div>
            </div>
            <h1 className="text-xl md:text-2xl font-black uppercase tracking-wider text-slate-950">
              Sri Lanka Institute of Textile & Apparel (SLITA)
            </h1>
            <p className="text-xs font-bold text-slate-700 uppercase tracking-widest">
              Ministry of Industry • Government of Sri Lanka
            </p>
            <p className="text-[10px] text-slate-500 font-mono">
              No. 02, Kandawala Estate, Ratmalana, Sri Lanka • Official Portal: www.slita.ac.lk
            </p>

            <div className="pt-3 flex flex-wrap items-center justify-between text-[11px] text-slate-600 border-t border-slate-200 mt-4">
              <div>
                <strong>Document Ref:</strong>{' '}
                <span className="font-mono text-slate-900">{reportData.report_id}</span>
              </div>
              <div>
                <strong>Generated On:</strong>{' '}
                <span className="font-mono text-slate-900">
                  {new Date(reportData.generated_at).toLocaleString()}
                </span>
              </div>
              <div>
                <strong>Official Capacity:</strong>{' '}
                <span className="font-semibold text-slate-900">
                  {reportData.generated_by?.designation || reportData.generated_by?.name}
                </span>
              </div>
            </div>
          </div>

          {/* Institutional Master Report View (DG & Chairman) */}
          {reportType === 'institutional' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Executive Mandate
                </h2>
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  Institutional Master Performance & Operations Audit
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  This comprehensive progress summary consolidates operations across the Operations Wing, Training & Technical Wing, and Academic Wing. Authorized exclusively for executive review by the Director General and Chairman of the Board of Governors.
                </p>
              </div>

              {/* High-Level Institutional Aggregate Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                    Active Workforce
                  </span>
                  <div className="text-2xl font-black text-slate-900 mt-1">
                    {reportData.summary.total_active_staff}
                  </div>
                  <span className="text-[10px] text-slate-400">Total institutional cadre</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                    Total Tasks Active
                  </span>
                  <div className="text-2xl font-black text-sky-700 mt-1">
                    {reportData.summary.total_tasks}
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {reportData.summary.completed_tasks} completed
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                    Institutional Progress
                  </span>
                  <div className="text-2xl font-black text-emerald-600 mt-1">
                    {reportData.summary.institutional_avg_progress}%
                  </div>
                  <span className="text-[10px] text-slate-400">Average milestone rate</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                    Critical Tasks
                  </span>
                  <div className="text-2xl font-black text-rose-600 mt-1">
                    {reportData.summary.critical_priority_tasks}
                  </div>
                  <span className="text-[10px] text-slate-400">High-priority items</span>
                </div>
              </div>

              {/* Wings Breakdown Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  1. Operational Wings Summary
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Wing Code & Name</th>
                        <th className="py-2.5 px-3 text-center">Depts</th>
                        <th className="py-2.5 px-3 text-center">Personnel</th>
                        <th className="py-2.5 px-3 text-center">Tasks Active</th>
                        <th className="py-2.5 px-3 text-center">Avg. Progress</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reportData.wings.map((w) => (
                        <tr key={w.id} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {w.name}
                            <span className="text-[10px] font-mono text-slate-400 ml-1.5">({w.code})</span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium">{w.total_departments}</td>
                          <td className="py-2.5 px-3 text-center font-medium">{w.total_personnel}</td>
                          <td className="py-2.5 px-3 text-center font-medium">{w.total_tasks}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="font-bold text-sky-700">{w.avg_progress}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Departments Breakdown Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  2. Departmental Cadre & Task Progress Matrix
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="py-2 px-3">Department</th>
                        <th className="py-2 px-3">HoD / In-Charge</th>
                        <th className="py-2 px-3 text-center">Staff Count</th>
                        <th className="py-2 px-3 text-center">Tasks Assigned</th>
                        <th className="py-2 px-3 text-center">Completion Rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {reportData.departments.map((d) => (
                        <tr key={d.id}>
                          <td className="py-2 px-3 font-medium text-slate-900">
                            {d.name} <span className="text-[10px] text-slate-400">({d.code})</span>
                          </td>
                          <td className="py-2 px-3 text-slate-700">{d.hod_name || 'Designated HoD'}</td>
                          <td className="py-2 px-3 text-center">{d.staff_count}</td>
                          <td className="py-2 px-3 text-center">{d.tasks_count}</td>
                          <td className="py-2 px-3 text-center font-bold text-sky-700">
                            {d.avg_progress}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Departmental Report View */}
          {reportType === 'department' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Department Evaluation Review
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {reportData.department.name} ({reportData.department.code})
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-slate-600 mt-2">
                  <div>
                    <strong>Wing:</strong> {reportData.department.wing_name}
                  </div>
                  <div>
                    <strong>Head of Dept:</strong> {reportData.department.hod_name}
                  </div>
                  <div>
                    <strong>Allocated Budget:</strong> Rs. {(reportData.department.budget_allocated / 1000000).toFixed(1)}M
                  </div>
                  <div>
                    <strong>Active Personnel:</strong> {reportData.cadre_summary?.length || 0}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Department Cadre & Individual Productivity Breakdown
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Officer Name</th>
                        <th className="py-2.5 px-3">Designation & Cadre</th>
                        <th className="py-2.5 px-3 text-center">Rank</th>
                        <th className="py-2.5 px-3 text-center">Tasks Assigned</th>
                        <th className="py-2.5 px-3 text-center">Completed</th>
                        <th className="py-2.5 px-3 text-center">Logged Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reportData.cadre_summary?.map((staff) => (
                        <tr key={staff.id}>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{staff.full_name}</td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {staff.designation} <span className="text-[10px] font-mono text-slate-400">({staff.salary_cadre})</span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-slate-700">{staff.rank_level}</td>
                          <td className="py-2.5 px-3 text-center">{staff.total_tasks}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-600">{staff.completed_tasks}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-medium">{staff.total_hours} hrs</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Individual Performance Card View */}
          {reportType === 'individual' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Officer Performance Statement
                </span>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-1">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{reportData.officer.full_name}</h3>
                    <p className="text-xs text-slate-600">{reportData.officer.designation} • {reportData.officer.salary_cadre}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
                      Hierarchy Rank: Level {reportData.officer.rank_level} of 10
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-slate-600 mt-4 pt-3 border-t border-slate-200">
                  <div><strong>Employee ID:</strong> {reportData.officer.employee_id}</div>
                  <div><strong>Department:</strong> {reportData.officer.department_name || reportData.officer.wing_name}</div>
                  <div><strong>Official Email:</strong> {reportData.officer.email}</div>
                  <div><strong>Direct Line Manager:</strong> {reportData.officer.supervisor_name || 'Director General'}</div>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Tasks Assigned</span>
                  <span className="text-xl font-bold text-slate-900">{reportData.metrics.total_tasks}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Tasks Completed</span>
                  <span className="text-xl font-bold text-emerald-600">{reportData.metrics.completed_tasks}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Average Progress</span>
                  <span className="text-xl font-bold text-sky-700">{reportData.metrics.average_progress_percentage}%</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Hours Logged</span>
                  <span className="text-xl font-bold text-slate-900">{reportData.metrics.total_hours_logged} hrs</span>
                </div>
              </div>

              {/* Tasks List */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Assigned Responsibilities & Status
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 border-b border-slate-200 text-[10px] font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Task Title</th>
                        <th className="py-2.5 px-3">Assigned By</th>
                        <th className="py-2.5 px-3 text-center">Priority</th>
                        <th className="py-2.5 px-3 text-center">Progress</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reportData.tasks.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2 px-3 font-semibold text-slate-900">{t.title}</td>
                          <td className="py-2 px-3 text-slate-600">{t.assigner_name}</td>
                          <td className="py-2 px-3 text-center font-bold text-slate-700">{t.priority}</td>
                          <td className="py-2 px-3 text-center font-bold text-sky-700">{t.completion_percentage}%</td>
                          <td className="py-2 px-3 text-center">
                            <span className="text-[10px] font-bold uppercase">{t.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Formal Institutional Sign-Off Block */}
          <div className="pt-8 border-t-2 border-slate-900 mt-10">
            <div className="grid grid-cols-2 gap-8 text-center text-xs">
              <div className="space-y-1">
                <div className="h-14 flex items-end justify-center">
                  <span className="font-serif italic text-slate-400">[Digital Verification Seal]</span>
                </div>
                <div className="border-t border-slate-400 pt-2 font-bold text-slate-900">
                  Eng. Bandula Egodage
                </div>
                <div className="text-[11px] text-slate-500">Director General / CEO</div>
                <div className="text-[10px] text-slate-400">Sri Lanka Institute of Textile & Apparel</div>
              </div>

              <div className="space-y-1">
                <div className="h-14 flex items-end justify-center">
                  <span className="font-serif italic text-slate-400">[Digital Verification Seal]</span>
                </div>
                <div className="border-t border-slate-400 pt-2 font-bold text-slate-900">
                  Prof. Mohan De Silva
                </div>
                <div className="text-[11px] text-slate-500">Chairman & Board of Governors</div>
                <div className="text-[10px] text-slate-400">Sri Lanka Institute of Textile & Apparel</div>
              </div>
            </div>

            <div className="mt-8 text-center text-[10px] text-slate-400 font-mono">
              SLITA Information System (SIS) • Formal Automated Cryptographic Audit ID: {reportData.report_id}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
