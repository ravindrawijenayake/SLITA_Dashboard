import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { MetricCard } from '../components/MetricCard';
import { Modal } from '../components/Modal';
import {
  Target,
  Trophy,
  Award,
  TrendingUp,
  Filter,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpDown,
  Building2,
  UserCheck,
  Edit3,
  Percent,
  SlidersHorizontal,
  ChevronRight
} from 'lucide-react';

export function KpiDashboard() {
  const { currentUser, isSuperAdmin, isChairman, isDG } = useAuth();
  const [kpis, setKpis] = useState([]);
  const [rankings, setRankings] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('rankings'); // 'rankings' | 'all-kpis'

  // Filters
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedCadre, setSelectedCadre] = useState('ALL');
  const [selectedTier, setSelectedTier] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [selectedKpi, setSelectedKpi] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    user_id: '',
    title: '',
    description: '',
    target_value: '',
    unit: 'Units',
    target_date: '',
    department_id: '',
  });

  const [updateFormData, setUpdateFormData] = useState({
    achieved_value: '',
    status: 'IN_PROGRESS',
    notes: ''
  });

  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [kpiRes, rankingRes, usersRes, deptsRes] = await Promise.all([
        api.get('/kpis'),
        api.get('/kpis/ranking'),
        api.get('/users'),
        api.get('/departments')
      ]);

      setKpis(kpiRes.data || []);
      setRankings(rankingRes.data || []);
      setStaffList(usersRes.data || []);
      setDepartments(deptsRes.data || []);
    } catch (err) {
      console.error('Error fetching KPI data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Tier classification helper
  function getPbisTier(percentage) {
    const val = parseFloat(percentage) || 0;
    if (val >= 90) return { name: 'Tier 1: Exceptional', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', badge: 'Tier 1 (≥90%)', incentive: '100% Incentive' };
    if (val >= 75) return { name: 'Tier 2: Commendable', color: 'bg-sky-50 text-sky-700 border-sky-200', badge: 'Tier 2 (75-89%)', incentive: '75% Incentive' };
    if (val >= 60) return { name: 'Tier 3: Satisfactory', color: 'bg-amber-50 text-amber-700 border-amber-200', badge: 'Tier 3 (60-74%)', incentive: '50% Incentive' };
    return { name: 'Tier 4: Needs Improvement', color: 'bg-rose-50 text-rose-700 border-rose-200', badge: 'Tier 4 (<60%)', incentive: 'Performance Review' };
  }

  // Assign KPI Submit
  async function handleAssignSubmit(e) {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    try {
      const targetStaff = staffList.find(s => s.id === formData.user_id);
      await api.post('/kpis', {
        user_id: formData.user_id,
        title: formData.title,
        description: formData.description,
        target_value: parseFloat(formData.target_value),
        unit: formData.unit,
        target_date: formData.target_date,
        department_id: formData.department_id || targetStaff?.department_id || null,
      });

      setActionSuccess('Key Performance Indicator (KPI) successfully assigned to staff member.');
      setShowAssignModal(false);
      setFormData({
        user_id: '',
        title: '',
        description: '',
        target_value: '',
        unit: 'Units',
        target_date: '',
        department_id: '',
      });
      fetchData();
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to assign KPI');
    }
  }

  // Update KPI Progress Submit
  async function handleUpdateSubmit(e) {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    try {
      await api.put(`/kpis/${selectedKpi.id}`, {
        achieved_value: parseFloat(updateFormData.achieved_value),
        status: updateFormData.status,
        notes: updateFormData.notes
      });

      setActionSuccess(`KPI progress updated for ${selectedKpi.title}`);
      setShowUpdateModal(false);
      setSelectedKpi(null);
      fetchData();
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to update KPI progress');
    }
  }

  // Filter rankings
  const filteredRankings = rankings.filter(r => {
    const matchesDept = selectedDept === 'ALL' || r.department_id === selectedDept;
    const matchesCadre = selectedCadre === 'ALL' || (r.salary_cadre && r.salary_cadre.includes(selectedCadre));
    const tier = getPbisTier(r.avg_kpi_achievement);
    const matchesTier = selectedTier === 'ALL' || tier.name.startsWith(selectedTier);
    const matchesSearch = !searchQuery || 
      r.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.designation?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.employee_id?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesCadre && matchesTier && matchesSearch;
  });

  // Filter individual KPIs
  const filteredKpis = kpis.filter(k => {
    const matchesDept = selectedDept === 'ALL' || k.department_id === selectedDept;
    const matchesSearch = !searchQuery || 
      k.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      k.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      k.user_designation?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesSearch;
  });

  // Overall statistics
  const avgOverall = rankings.length > 0
    ? (rankings.reduce((acc, curr) => acc + (parseFloat(curr.avg_kpi_achievement) || 0), 0) / rankings.length).toFixed(1)
    : 0;
  
  const tier1Count = rankings.filter(r => parseFloat(r.avg_kpi_achievement) >= 90).length;
  const tier2Count = rankings.filter(r => parseFloat(r.avg_kpi_achievement) >= 75 && parseFloat(r.avg_kpi_achievement) < 90).length;
  const tier4Count = rankings.filter(r => parseFloat(r.avg_kpi_achievement) < 60).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-xl border border-indigo-900/50">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 uppercase tracking-widest">
              Institutional Framework
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30 uppercase tracking-widest flex items-center gap-1">
              <Award className="w-3 h-3" /> PBIS Aligned
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Target className="w-7 h-7 text-indigo-400" />
            KPI Tracking & Performance-Based Incentive System
          </h1>
          <p className="text-xs text-indigo-200/80 mt-1">
            Executive oversight of institutional targets, staff KPI achievement, and ranking for future incentive enactments.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-semibold cursor-pointer transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          {(isSuperAdmin || isDG || isChairman || currentUser?.rank_level >= 5) && (
            <button
              onClick={() => setShowAssignModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-indigo-500 to-sky-500 hover:from-indigo-600 hover:to-sky-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/20 cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4" /> Assign New KPI
            </button>
          )}
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Institutional KPI Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Avg Institutional KPI"
          value={`${avgOverall}%`}
          subtitle="Across all SLITA cadres"
          icon={TrendingUp}
          color="indigo"
        />
        <MetricCard
          title="Tier 1 High Achievers"
          value={tier1Count}
          subtitle="Achieved ≥ 90% target"
          icon={Trophy}
          color="emerald"
        />
        <MetricCard
          title="Tier 2 Commendable"
          value={tier2Count}
          subtitle="Achieved 75% - 89% target"
          icon={Award}
          color="sky"
        />
        <MetricCard
          title="Under Review (<60%)"
          value={tier4Count}
          subtitle="Requires supervisory focus"
          icon={AlertCircle}
          color="rose"
        />
      </div>

      {/* PBIS Tier Legend Guide */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Award className="w-4 h-4 text-indigo-600" /> Performance-Based Incentive System (PBIS) Tier Framework
          </h3>
          <span className="text-[11px] text-slate-500">Ministry of Industry & SLITA Cadre Alignment</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/50">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
              <span>Tier 1: Exceptional</span>
              <span className="text-[10px] bg-emerald-200 text-emerald-900 px-1.5 py-0.5 rounded">≥ 90%</span>
            </div>
            <p className="text-[11px] text-emerald-700 mt-1 font-medium">Eligible for maximum institutional performance incentive.</p>
          </div>
          <div className="p-2.5 rounded-lg border border-sky-200 bg-sky-50/50">
            <div className="flex items-center justify-between text-xs font-bold text-sky-800">
              <span>Tier 2: Commendable</span>
              <span className="text-[10px] bg-sky-200 text-sky-900 px-1.5 py-0.5 rounded">75% - 89%</span>
            </div>
            <p className="text-[11px] text-sky-700 mt-1 font-medium">Standard institutional incentive enactment rate.</p>
          </div>
          <div className="p-2.5 rounded-lg border border-amber-200 bg-amber-50/50">
            <div className="flex items-center justify-between text-xs font-bold text-amber-800">
              <span>Tier 3: Satisfactory</span>
              <span className="text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded">60% - 74%</span>
            </div>
            <p className="text-[11px] text-amber-700 mt-1 font-medium">Baseline operational threshold met.</p>
          </div>
          <div className="p-2.5 rounded-lg border border-rose-200 bg-rose-50/50">
            <div className="flex items-center justify-between text-xs font-bold text-rose-800">
              <span>Tier 4: Needs Improvement</span>
              <span className="text-[10px] bg-rose-200 text-rose-900 px-1.5 py-0.5 rounded">&lt; 60%</span>
            </div>
            <p className="text-[11px] text-rose-700 mt-1 font-medium">Mandatory supervisory review & performance mentoring.</p>
          </div>
        </div>
      </div>

      {/* Tabs and Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-b border-slate-200 px-6 py-3 gap-3 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('rankings')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'rankings'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Staff PBIS Ranking Table ({filteredRankings.length})
            </button>
            <button
              onClick={() => setActiveTab('all-kpis')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'all-kpis'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              Individual KPI Registry ({filteredKpis.length})
            </button>
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff or KPI..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 w-48"
              />
            </div>

            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">All PBIS Tiers</option>
              <option value="Tier 1">Tier 1 (≥90%)</option>
              <option value="Tier 2">Tier 2 (75-89%)</option>
              <option value="Tier 3">Tier 3 (60-74%)</option>
              <option value="Tier 4">Tier 4 (&lt;60%)</option>
            </select>
          </div>
        </div>

        {/* TAB 1: PBIS Staff Ranking Table */}
        {activeTab === 'rankings' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-12 text-center">Rank</th>
                  <th className="py-3 px-4">Staff Member & Cadre</th>
                  <th className="py-3 px-4">Department / Wing</th>
                  <th className="py-3 px-4 text-center">Assigned KPIs</th>
                  <th className="py-3 px-4">KPI Achievement Rate</th>
                  <th className="py-3 px-4">PBIS Incentive Tier</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredRankings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No staff members match the selected criteria.
                    </td>
                  </tr>
                ) : (
                  filteredRankings.map((staff, idx) => {
                    const achievement = parseFloat(staff.avg_kpi_achievement) || 0;
                    const tier = getPbisTier(achievement);
                    const isTopThree = idx < 3;

                    return (
                      <tr key={staff.id ? `${staff.id}-${idx}` : idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 text-center font-bold">
                          {isTopThree ? (
                            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-black ${
                              idx === 0 ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                              idx === 1 ? 'bg-slate-200 text-slate-800 border border-slate-300' :
                              'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {idx + 1}
                            </span>
                          ) : (
                            <span className="text-slate-500 font-semibold">{idx + 1}</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{staff.full_name}</div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <span>{staff.designation}</span>
                            {staff.salary_cadre && (
                              <span className="px-1.5 py-0.2 bg-slate-100 text-slate-700 border border-slate-200 rounded text-[9px] font-bold">
                                {staff.salary_cadre}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">{staff.email}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{staff.department_name || 'Executive Apex'}</div>
                          <div className="text-[11px] text-slate-400">{staff.wing_name || 'Apex Office'}</div>
                        </td>

                        <td className="py-3.5 px-4 text-center font-semibold">
                          <span className="inline-block px-2 py-0.5 bg-slate-100 text-slate-800 rounded font-bold text-xs">
                            {staff.kpi_count || 0}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 w-56">
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className={achievement >= 75 ? 'text-emerald-700' : achievement >= 60 ? 'text-amber-700' : 'text-rose-700'}>
                              {achievement}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                achievement >= 90 ? 'bg-emerald-500' :
                                achievement >= 75 ? 'bg-sky-500' :
                                achievement >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(achievement, 100)}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${tier.color}`}>
                            <Award className="w-3 h-3" />
                            {tier.badge}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">{tier.incentive}</div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedDept(staff.department_id || 'ALL');
                              setSearchQuery(staff.full_name);
                              setActiveTab('all-kpis');
                            }}
                            className="text-xs px-2.5 py-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            View KPIs
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: Individual KPI Registry */}
        {activeTab === 'all-kpis' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">KPI Title & Description</th>
                  <th className="py-3 px-4">Assigned Staff</th>
                  <th className="py-3 px-4">Immediate Supervisor</th>
                  <th className="py-3 px-4 text-center">Target</th>
                  <th className="py-3 px-4 text-center">Achieved</th>
                  <th className="py-3 px-4">Progress %</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredKpis.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No KPIs recorded under this view.
                    </td>
                  </tr>
                ) : (
                  filteredKpis.map((kpi) => {
                    const pct = parseFloat(kpi.achievement_percentage) || 0;
                    return (
                      <tr key={kpi.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-bold text-slate-900">{kpi.title}</div>
                          {kpi.description && (
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{kpi.description}</p>
                          )}
                          <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Target Date: {kpi.target_date || 'Ongoing'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{kpi.user_name}</div>
                          <div className="text-[11px] text-slate-500">{kpi.user_designation}</div>
                          {kpi.salary_cadre && (
                            <span className="text-[9px] px-1 bg-slate-100 text-slate-600 rounded font-mono">
                              {kpi.salary_cadre}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {kpi.assigned_by_name}
                        </td>

                        <td className="py-3.5 px-4 text-center font-bold text-slate-900">
                          {kpi.target_value} <span className="text-[10px] text-slate-500 font-normal">{kpi.unit}</span>
                        </td>

                        <td className="py-3.5 px-4 text-center font-bold text-indigo-700">
                          {kpi.achieved_value} <span className="text-[10px] text-slate-500 font-normal">{kpi.unit}</span>
                        </td>

                        <td className="py-3.5 px-4 w-44">
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className={pct >= 90 ? 'text-emerald-700' : pct >= 75 ? 'text-sky-700' : pct >= 60 ? 'text-amber-700' : 'text-rose-700'}>
                              {pct}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct >= 90 ? 'bg-emerald-500' : pct >= 75 ? 'bg-sky-500' : pct >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            kpi.status === 'ACHIEVED' ? 'bg-emerald-100 text-emerald-800' :
                            kpi.status === 'EXCEEDED' ? 'bg-purple-100 text-purple-800' :
                            kpi.status === 'BEHIND' ? 'bg-rose-100 text-rose-800' :
                            'bg-sky-100 text-sky-800'
                          }`}>
                            {kpi.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedKpi(kpi);
                              setUpdateFormData({
                                achieved_value: kpi.achieved_value,
                                status: kpi.status,
                                notes: kpi.notes || ''
                              });
                              setShowUpdateModal(true);
                            }}
                            className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1 ml-auto"
                          >
                            <Edit3 className="w-3 h-3" /> Update
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Assign New KPI */}
      {showAssignModal && (
        <Modal
          title="Assign Key Performance Indicator (KPI)"
          onClose={() => setShowAssignModal(false)}
        >
          <form onSubmit={handleAssignSubmit} className="space-y-4">
            {actionError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Assignee (Subordinate Staff Member) *
              </label>
              <select
                required
                value={formData.user_id}
                onChange={(e) => {
                  const uid = e.target.value;
                  const st = staffList.find(s => s.id === uid);
                  setFormData(prev => ({ ...prev, user_id: uid, department_id: st?.department_id || '' }));
                }}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="">Select Staff Member...</option>
                {staffList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} — {s.designation} ({s.salary_cadre || 'Staff'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                KPI Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Conduct 120 Textile Testing Calibration Runs"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Description & Success Metrics
              </label>
              <textarea
                rows={2}
                placeholder="Detailed criteria, institutional standards, or deliverables required..."
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Target Value *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. 120"
                  value={formData.target_value}
                  onChange={(e) => setFormData(prev => ({ ...prev, target_value: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Metric Unit *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tests, Hours, Audits, LKR"
                  value={formData.unit}
                  onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Target Due Date
                </label>
                <input
                  type="date"
                  value={formData.target_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, target_date: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Department
                </label>
                <select
                  value={formData.department_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, department_id: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">Department Assignment...</option>
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer"
              >
                Confirm KPI Assignment
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Update KPI Progress */}
      {showUpdateModal && selectedKpi && (
        <Modal
          title={`Update KPI: ${selectedKpi.title}`}
          onClose={() => {
            setShowUpdateModal(false);
            setSelectedKpi(null);
          }}
        >
          <form onSubmit={handleUpdateSubmit} className="space-y-4">
            {actionError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between font-bold text-slate-800">
                <span>Assigned Staff:</span>
                <span>{selectedKpi.user_name}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Target Value:</span>
                <span className="font-semibold">{selectedKpi.target_value} {selectedKpi.unit}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Currently Achieved:</span>
                <span className="font-semibold text-indigo-600">{selectedKpi.achieved_value} {selectedKpi.unit}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                New Achieved Value ({selectedKpi.unit}) *
              </label>
              <input
                type="number"
                step="any"
                required
                value={updateFormData.achieved_value}
                onChange={(e) => setUpdateFormData(prev => ({ ...prev, achieved_value: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Progress Status *
              </label>
              <select
                value={updateFormData.status}
                onChange={(e) => setUpdateFormData(prev => ({ ...prev, status: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="ACHIEVED">ACHIEVED</option>
                <option value="EXCEEDED">EXCEEDED</option>
                <option value="BEHIND">BEHIND</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Verification / Supervisory Notes
              </label>
              <textarea
                rows={3}
                placeholder="Details of evidence submitted, audit records, or milestones met..."
                value={updateFormData.notes}
                onChange={(e) => setUpdateFormData(prev => ({ ...prev, notes: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowUpdateModal(false);
                  setSelectedKpi(null);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer"
              >
                Save Progress
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
