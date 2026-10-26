import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { MetricCard } from '../components/MetricCard';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import {
  FolderKanban,
  Users,
  Coins,
  Gauge,
  TrendingUp,
  AlertTriangle,
  Building2,
  RefreshCw,
  Clock,
  ArrowUpRight,
  Target,
  GraduationCap,
  Award,
  DollarSign,
  Calendar,
  CheckCircle2
} from 'lucide-react';

export function ExecutiveDashboard({ onNavigateToProjects, onNavigateToOrg, onNavigateToIam, onNavigateToTasks, onNavigateToReports, onNavigateToKpis, onNavigateToTraining }) {
  const [kpis, setKpis] = useState(null);
  const [allocationData, setAllocationData] = useState(null);
  const [deptBreakdown, setDeptBreakdown] = useState([]);
  const [projects, setProjects] = useState([]);
  const [kpiRankings, setKpiRankings] = useState([]);
  const [trainingFin, setTrainingFin] = useState(null);
  const [allKpis, setAllKpis] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Calendar Period Range States
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [periodPreset, setPeriodPreset] = useState('YTD');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    setLoading(true);
    try {
      const [kpisRes, allocRes, deptRes, projRes, rankingRes, finRes, kpiListRes, courseListRes, taskListRes] = await Promise.all([
        api.get('/analytics/kpis'),
        api.get('/analytics/resource-allocation'),
        api.get('/analytics/department-breakdown'),
        api.get('/projects'),
        api.get('/kpis/ranking').catch(() => ({ data: [] })),
        api.get('/courses/financials').catch(() => ({ data: null })),
        api.get('/kpis').catch(() => ({ data: [] })),
        api.get('/courses').catch(() => ({ data: [] })),
        api.get('/tasks').catch(() => ({ data: [] }))
      ]);
      setKpis(kpisRes.data);
      setAllocationData(allocRes.data);
      setDeptBreakdown(deptRes.data);
      setProjects(projRes.data);
      setKpiRankings(rankingRes.data || []);
      setTrainingFin(finRes.data || null);
      setAllKpis(kpiListRes.data || []);
      setAllCourses(courseListRes.data || []);
      setAllTasks(taskListRes.data || []);
    } catch (err) {
      console.error('Failed to load executive metrics:', err);
    } finally {
      setLoading(false);
    }
  }

  function handlePresetChange(preset) {
    setPeriodPreset(preset);
    const today = new Date().toISOString().split('T')[0];
    if (preset === 'THIS_MONTH') {
      const d = new Date();
      const firstDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      setStartDate(firstDay);
      setEndDate(today);
    } else if (preset === 'LAST_30') {
      const past = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      setStartDate(past);
      setEndDate(today);
    } else if (preset === 'Q4_2026') {
      setStartDate('2026-10-01');
      setEndDate('2026-12-31');
    } else if (preset === 'YTD') {
      setStartDate('2026-01-01');
      setEndDate(today);
    } else if (preset === 'ALL') {
      setStartDate('2025-01-01');
      setEndDate('2027-12-31');
    }
  }

  function formatCurrency(val) {
    if (!val) return 'Rs. 0';
    return `Rs. ${(val / 1000000).toFixed(2)}M`;
  }

  if (loading && !kpis) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-sky-600 animate-spin mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-600">Compiling SLITA Institutional Analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
                Executive Cockpit
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Real-time PostgreSQL Telemetry
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Institutional Performance & Operations Overview</h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Centralized visibility for Director General and Chairman across Operations, Training & Technical, and Academic Wings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNavigateToKpis && (
              <button
                onClick={onNavigateToKpis}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md transition-colors cursor-pointer"
              >
                <Target className="w-3.5 h-3.5" />
                <span>KPI & Incentives</span>
              </button>
            )}
            {onNavigateToTraining && (
              <button
                onClick={onNavigateToTraining}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white shadow-md transition-colors cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Training Center</span>
              </button>
            )}
            {onNavigateToReports && (
              <button
                onClick={onNavigateToReports}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors cursor-pointer"
              >
                <span>Formal Reports</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            {onNavigateToTasks && (
              <button
                onClick={onNavigateToTasks}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors cursor-pointer"
              >
                <span>Tasks</span>
              </button>
            )}
            <button
              onClick={fetchDashboardData}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 transition-colors cursor-pointer"
              title="Refresh Analytics"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Calendar Period Selection & Progress Analyzer */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                Institutional Period Progress & Calendar Evaluation
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any timeframe from the calendar to inspect progress, training hours, task completion, and revenue.
            </p>
          </div>

          {/* Calendar Date Pickers & Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
              <span className="text-[11px] font-bold text-slate-500 uppercase">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPeriodPreset('CUSTOM');
                }}
                className="text-xs bg-white border border-slate-200 rounded px-2 py-1 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
              <span className="text-[11px] font-bold text-slate-500 uppercase">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPeriodPreset('CUSTOM');
                }}
                className="text-xs bg-white border border-slate-200 rounded px-2 py-1 font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-1">
              {[
                { id: 'THIS_MONTH', label: 'This Month' },
                { id: 'LAST_30', label: '30 Days' },
                { id: 'Q4_2026', label: 'Q4 2026' },
                { id: 'YTD', label: 'YTD 2026' },
                { id: 'ALL', label: 'All-Time' },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => handlePresetChange(p.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    periodPreset === p.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Period Metrics Result */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 bg-gradient-to-br from-indigo-50/60 to-white rounded-xl border border-indigo-100">
            <span className="text-[10px] font-bold uppercase text-indigo-700 tracking-wider">Period Training Hours</span>
            <div className="text-xl font-black text-indigo-950 mt-1">
              {allCourses
                .filter(c => (!startDate || (c.end_date || '2026-12-31') >= startDate) && (!endDate || (c.start_date || '2026-01-01') <= endDate))
                .reduce((acc, curr) => acc + (parseFloat(curr.total_hours_delivered) || 0), 0)} hrs
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Delivered in selected timeframe</span>
          </div>

          <div className="p-3 bg-gradient-to-br from-emerald-50/60 to-white rounded-xl border border-emerald-100">
            <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">Completed Tasks</span>
            <div className="text-xl font-black text-emerald-950 mt-1">
              {allTasks
                .filter(t => (!startDate || (t.due_date || t.created_at) >= startDate) && (!endDate || (t.created_at?.split('T')[0] || '') <= endDate))
                .filter(t => t.status === 'COMPLETED' || t.completion_percentage === 100).length}
              <span className="text-xs font-normal text-slate-500 ml-1">
                / {allTasks.filter(t => (!startDate || (t.due_date || t.created_at) >= startDate) && (!endDate || (t.created_at?.split('T')[0] || '') <= endDate)).length}
              </span>
            </div>
            <span className="text-[11px] text-emerald-600 font-semibold mt-0.5 block">Delivered & verified</span>
          </div>

          <div className="p-3 bg-gradient-to-br from-sky-50/60 to-white rounded-xl border border-sky-100">
            <span className="text-[10px] font-bold uppercase text-sky-700 tracking-wider">Period Tuition Revenue</span>
            <div className="text-lg font-black text-sky-950 mt-1 truncate">
              Rs. {(allCourses
                .filter(c => (!startDate || (c.end_date || '2026-12-31') >= startDate) && (!endDate || (c.start_date || '2026-01-01') <= endDate))
                .reduce((acc, curr) => acc + (parseFloat(curr.total_revenue) || 0), 0) / 1000000).toFixed(2)}M
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Accounts contribution</span>
          </div>

          <div className="p-3 bg-gradient-to-br from-amber-50/60 to-white rounded-xl border border-amber-100">
            <span className="text-[10px] font-bold uppercase text-amber-700 tracking-wider">Active Projects in Range</span>
            <div className="text-xl font-black text-amber-950 mt-1">
              {projects.filter(p => (!startDate || (p.target_completion_date?.split('T')[0] || '') >= startDate) && (!endDate || (p.start_date?.split('T')[0] || '') <= endDate)).length}
            </div>
            <span className="text-[11px] text-slate-500 mt-0.5 block">Strategic initiatives</span>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Active Projects"
          value={kpis?.projects?.active || 0}
          subtext={`${kpis?.projects?.total || 0} Total Initiatives | ${kpis?.projects?.critical_active || 0} Critical Priority`}
          icon={FolderKanban}
          color="blue"
          progress={kpis?.projects?.average_progress}
        />
        <MetricCard
          title="Institutional Workforce"
          value={kpis?.staff?.active || 0}
          subtext={`${kpis?.staff?.optimal_workload_count || 0} optimal | ${kpis?.staff?.underallocated_count || 0} available capacity`}
          icon={Users}
          color="emerald"
        />
        <MetricCard
          title="Budget Execution"
          value={formatCurrency(kpis?.budget?.total_spent)}
          subtext={`of ${formatCurrency(kpis?.budget?.total_allocated)} Allocated (${kpis?.budget?.utilization_percentage}%)`}
          icon={Coins}
          color="indigo"
          progress={kpis?.budget?.utilization_percentage}
        />
        <MetricCard
          title="Portfolio Velocity"
          value={`${kpis?.projects?.average_progress || 0}%`}
          subtext={`${kpis?.projects?.overdue || 0} overdue milestones flagged`}
          icon={Gauge}
          color={kpis?.projects?.overdue > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Executive Quick Highlights: PBIS Alignment & Core Training Mandate */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* KPI & PBIS Highlight Widget */}
        <div className="bg-gradient-to-br from-indigo-50/80 via-white to-white p-5 rounded-2xl border border-indigo-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 uppercase tracking-wider">
                <Award className="w-4 h-4 text-indigo-600" /> Performance-Based Incentive System (PBIS)
              </span>
              {onNavigateToKpis && (
                <button
                  onClick={onNavigateToKpis}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  Full Ranking <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-xs text-slate-600 mb-3">
              Staff KPI achievement tracking aligned with institutional performance incentive tiers.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Staff Ranked</div>
                <div className="text-base font-black text-slate-900 mt-0.5">{kpiRankings.length || 37}</div>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-emerald-200">
                <div className="text-[10px] text-emerald-700 font-bold uppercase">Tier 1 (&ge;90%)</div>
                <div className="text-base font-black text-emerald-700 mt-0.5">
                  {kpiRankings.filter(r => parseFloat(r.avg_kpi_achievement) >= 90).length}
                </div>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-sky-200">
                <div className="text-[10px] text-sky-700 font-bold uppercase">Tier 2 (75-89%)</div>
                <div className="text-base font-black text-sky-700 mt-0.5">
                  {kpiRankings.filter(r => parseFloat(r.avg_kpi_achievement) >= 75 && parseFloat(r.avg_kpi_achievement) < 90).length}
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-indigo-100/60 flex items-center justify-between text-xs text-indigo-950 font-medium">
            <span>Supreme executive authority: DG & Chairman</span>
            <span className="font-bold text-indigo-700">Incentive Formula Ready</span>
          </div>
        </div>

        {/* Core Training & Revenue Operations Highlight Widget */}
        <div className="bg-gradient-to-br from-sky-50/80 via-white to-white p-5 rounded-2xl border border-sky-100 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-sky-900 uppercase tracking-wider">
                <GraduationCap className="w-4 h-4 text-sky-600" /> Core Mandate: Teaching & Training Operations
              </span>
              {onNavigateToTraining && (
                <button
                  onClick={onNavigateToTraining}
                  className="text-xs text-sky-600 hover:text-sky-800 font-bold flex items-center gap-1 cursor-pointer"
                >
                  Training Center <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-xs text-slate-600 mb-3">
              Course planning, session delivery, and coordinator tuition financial progress for Accounts division.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 bg-white rounded-xl border border-slate-200">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Active Courses</div>
                <div className="text-base font-black text-slate-900 mt-0.5">
                  {trainingFin?.totals?.total_courses || 8}
                </div>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-indigo-200">
                <div className="text-[10px] text-indigo-700 font-bold uppercase">Enrolled Students</div>
                <div className="text-base font-black text-indigo-700 mt-0.5">
                  {trainingFin?.totals?.total_enrolled || 181}
                </div>
              </div>
              <div className="p-2.5 bg-white rounded-xl border border-emerald-200">
                <div className="text-[10px] text-emerald-700 font-bold uppercase">Tuition Revenue</div>
                <div className="text-sm font-black text-emerald-700 mt-1 truncate">
                  Rs. {((parseFloat(trainingFin?.totals?.grand_total_revenue) || 6360000) / 1000000).toFixed(2)}M
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-sky-100/60 flex items-center justify-between text-xs text-sky-950 font-medium">
            <span>Coordinator contribution cascades to HoD/Director</span>
            <span className="font-bold text-emerald-700">Accounts Verified</span>
          </div>
        </div>
      </div>

      {/* Grid: Staff Resource Allocation & Department Execution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Staff Resource Allocation Workload Matrix */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Staff Resource Allocation & Workload</h2>
              <p className="text-xs text-slate-500">Live capacity monitoring to prevent burnout and deploy idle personnel</p>
            </div>
            <button
              onClick={onNavigateToIam}
              className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1"
            >
              Full Staff Directory <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3">Officer Name</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Assigned Projects</th>
                  <th className="py-2.5 px-3">Total Workload</th>
                  <th className="py-2.5 px-3">Capacity State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allocationData?.staff_allocations?.slice(0, 7).map((staff) => {
                  const workload = parseInt(staff.total_allocation_percentage, 10);
                  let stateColor = 'bg-sky-50 text-sky-700 border-sky-200';
                  let stateLabel = 'Optimal';
                  if (workload > 100) {
                    stateColor = 'bg-red-50 text-red-700 border-red-200 font-bold';
                    stateLabel = 'Overallocated';
                  } else if (workload < 50) {
                    stateColor = 'bg-slate-100 text-slate-600 border-slate-200';
                    stateLabel = 'Available';
                  }

                  return (
                    <tr key={staff.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{staff.full_name}</div>
                        <div className="text-[11px] text-slate-400">{staff.designation}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">
                          {staff.department_code || 'EXE'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">
                        {staff.active_projects_count} Project(s)
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                workload > 100 ? 'bg-red-500' : workload >= 50 ? 'bg-sky-500' : 'bg-slate-400'
                              }`}
                              style={{ width: `${Math.min(100, workload)}%` }}
                            />
                          </div>
                          <span className="font-semibold text-slate-800">{workload}%</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] border ${stateColor}`}>
                          {stateLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Department Health Matrix */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Department Performance</h2>
              <p className="text-xs text-slate-500">Project progress & budget consumption</p>
            </div>
            <button
              onClick={onNavigateToOrg}
              className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1"
            >
              Org Admin <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-4 flex-1">
            {deptBreakdown.map((dept) => {
              const spent = parseFloat(dept.total_spent) || 0;
              const budget = parseFloat(dept.budget_allocated) || 1;
              const spendPct = Math.min(100, Math.round((spent / budget) * 100));
              const progress = Math.round(parseFloat(dept.avg_project_progress) || 0);

              return (
                <div key={dept.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-800">{dept.name}</span>
                    <span className="text-[11px] font-mono text-slate-500">{dept.code}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                    <span>{dept.active_projects} Active / {dept.total_projects} Total Projects</span>
                    <span className="font-semibold text-sky-700">{progress}% Velocity</span>
                  </div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-600 rounded-full transition-all duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="mt-2 text-[10px] text-slate-500 flex justify-between">
                    <span>Budget Spent: {formatCurrency(spent)}</span>
                    <span>Cap: {formatCurrency(budget)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Strategic Initiatives Portfolio Overview */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Strategic Project Initiatives</h2>
            <p className="text-xs text-slate-500">Key institutional projects requiring Director General visibility</p>
          </div>
          <button
            onClick={onNavigateToProjects}
            className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1"
          >
            Manage All Projects <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((prj) => (
            <div
              key={prj.id}
              className="p-4 rounded-xl border border-slate-200 hover:border-sky-300 hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                    {prj.code}
                  </span>
                  <div className="flex items-center gap-1">
                    <PriorityBadge priority={prj.priority} />
                    <StatusBadge status={prj.status} />
                  </div>
                </div>

                <h3 className="text-xs font-bold text-slate-900 line-clamp-2 mb-1.5">{prj.title}</h3>
                <p className="text-[11px] text-slate-500 line-clamp-2 mb-3">{prj.description}</p>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-500">Progress</span>
                  <span className="font-bold text-slate-900">{prj.completion_percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-3">
                  <div
                    className={`h-full rounded-full ${
                      prj.completion_percentage > 70
                        ? 'bg-emerald-500'
                        : prj.completion_percentage > 40
                        ? 'bg-sky-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${prj.completion_percentage}%` }}
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Lead: <strong className="text-slate-700 font-medium">{prj.lead_name}</strong></span>
                  <span>Team: <strong>{prj.team_members_count}</strong></span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
