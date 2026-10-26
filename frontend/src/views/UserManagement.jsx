import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import { RoleBadge, StatusBadge, PriorityBadge } from '../components/StatusBadge';
import { SalaryCodesTab } from './admin/SalaryCodesTab';
import { CmsContentTab } from './admin/CmsContentTab';
import {
  Users,
  UserPlus,
  Search,
  Edit2,
  Trash2,
  Key,
  FolderGit2,
  Building2,
  CheckCircle,
  AlertCircle,
  Mail,
  GraduationCap,
  FolderTree,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ChevronRight,
  RefreshCcw,
  X,
  Phone,
  Calendar,
  Layers,
  Award,
  DollarSign,
  TrendingUp,
  Clock,
  Eye,
  Check,
  Building
} from 'lucide-react';

// ─── Shared UI Helpers ────────────────────────────────────────────────────────
function Field({ label, required = false, children }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-rose-500 font-bold">*</span>}
      </label>
      {children}
    </div>
  );
}

const inp =
  'w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500/50 text-xs bg-white text-slate-800 placeholder-slate-400 transition-all';
const sel = inp;

const btn = {
  primary:
    'px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer',
  success:
    'px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer',
  secondary:
    'px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium text-xs transition-all cursor-pointer',
  danger:
    'p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer',
  icon: 'p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer',
};

function LoadingRow({ cols = 6 }) {
  return (
    <div className="py-12 flex flex-col items-center justify-center space-y-2 text-slate-400">
      <RefreshCcw className="w-6 h-6 animate-spin text-sky-500" />
      <span className="text-xs font-medium">Loading institutional records...</span>
    </div>
  );
}

// ─── Tab Definitions ──────────────────────────────────────────────────────────
const TABS = [
  { id: 'staff',   label: 'Staff & Personnel', icon: Users,        desc: 'Employee profiles, designations, cadres & roles' },
  { id: 'salary_codes', label: 'Salary Cadres & Codes', icon: Award, desc: 'Add / remove institutional salary codes & scales' },
  { id: 'cms_content', label: 'Front Page & CMS', icon: Eye, desc: 'Update front page banners, mottos & announcements' },
  { id: 'project', label: 'Institutional Projects', icon: FolderGit2, desc: 'Portfolio tracking, leads, budgets & timelines' },
  { id: 'dept',    label: 'Departments',        icon: Building2,    desc: 'Institutional wings, depts, budgets & mandates' },
  { id: 'section', label: 'Sections',           icon: FolderTree,   desc: 'Operational units within departments' },
  { id: 'course',  label: 'Courses & Training', icon: GraduationCap, desc: 'Academic diplomas, short courses & revenue' },
];

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
export function UserManagement({ initialTab = 'staff' }) {
  const { isSuperAdmin, currentUser } = useAuth();
  const [tab, setTab] = useState(initialTab);
  const [feedback, setFeedback] = useState(null);

  // Global counts for quick summary cards
  const [counts, setCounts] = useState({ staff: 0, projects: 0, depts: 0, courses: 0 });

  function showFeedback(type, message) {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  }

  useEffect(() => {
    fetchSummaryCounts();
  }, []);

  async function fetchSummaryCounts() {
    try {
      const [u, p, d, c] = await Promise.all([
        api.get('/users'),
        api.get('/projects'),
        api.get('/departments'),
        api.get('/courses'),
      ]);
      setCounts({
        staff: u.data?.length || 0,
        projects: p.data?.length || 0,
        depts: d.data?.length || 0,
        courses: c.data?.length || 0,
      });
    } catch (_) {
      // Non-blocking
    }
  }

  // Non-super-admins only see Staff Directory in view mode
  const visibleTabs = isSuperAdmin
    ? TABS
    : TABS.filter((t) => t.id === 'staff');

  return (
    <div className="space-y-6">
      {/* ── Page Header Banner ── */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 rounded-2xl text-white shadow-lg border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-sky-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-sky-400" /> SLITA Institutional Administration
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase border ${
                  isSuperAdmin
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                    : 'bg-slate-700 text-slate-300 border-slate-600'
                }`}
              >
                {isSuperAdmin ? 'Super Admin Mode (Full CRUD)' : 'Staff Directory Mode (Read-Only)'}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              Super Admin Master Management Hub
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              {isSuperAdmin
                ? 'Central administrative suite strictly reserved for the Director General (DG) and dedicated IT Officer. Seamlessly update employee cadres, manage institutional projects, configure departments, and control training programmes.'
                : 'Institutional Staff & Cadres Directory. Administrative updates for employee info, projects, departments, and courses require Super Administrator privileges.'}
            </p>
          </div>

          {/* Quick Metrics Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="bg-slate-800/80 backdrop-blur-sm border border-slate-700/80 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">Staff</div>
              <div className="text-lg font-bold text-sky-400">{counts.staff}</div>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-sm border border-slate-700/80 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">Projects</div>
              <div className="text-lg font-bold text-amber-400">{counts.projects}</div>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-sm border border-slate-700/80 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">Depts</div>
              <div className="text-lg font-bold text-indigo-400">{counts.depts}</div>
            </div>
            <div className="bg-slate-800/80 backdrop-blur-sm border border-slate-700/80 rounded-xl p-2.5 text-center">
              <div className="text-[10px] font-semibold text-slate-400 uppercase">Courses</div>
              <div className="text-lg font-bold text-emerald-400">{counts.courses}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Non-Admin Advisory ── */}
      {!isSuperAdmin && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 flex items-start gap-3 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <h4 className="font-bold">Institutional Access Restriction: Super Admin Only Facility</h4>
            <p className="mt-0.5 text-amber-800">
              You are currently viewing the Institutional Directory in read-only mode as <strong>{currentUser?.full_name}</strong> ({currentUser?.designation}). Modifying employee information, creating or updating institutional projects, departments, and courses is strictly reserved for the Director General (DG) and dedicated IT Officer.
            </p>
          </div>
        </div>
      )}

      {/* ── Feedback Notification Toast ── */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between gap-3 border shadow-sm animate-in fade-in duration-200 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-rose-50 text-rose-900 border-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Main Tabbed Container ── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50/70 overflow-x-auto">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-5 py-4 text-xs font-bold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                  active
                    ? 'border-sky-600 text-sky-700 bg-white shadow-xs'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
                <div className="text-left">
                  <div>{t.label}</div>
                  <div className={`text-[10px] font-normal ${active ? 'text-sky-600/70' : 'text-slate-400'} hidden md:block`}>
                    {t.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tab Panes */}
        <div className="p-6">
          {tab === 'staff'   && <StaffTab   showFeedback={showFeedback} isSuperAdmin={isSuperAdmin} onRefreshCount={fetchSummaryCounts} />}
          {tab === 'salary_codes' && isSuperAdmin && <SalaryCodesTab showFeedback={showFeedback} isSuperAdmin={isSuperAdmin} />}
          {tab === 'cms_content'  && isSuperAdmin && <CmsContentTab  showFeedback={showFeedback} isSuperAdmin={isSuperAdmin} />}
          {tab === 'project' && isSuperAdmin && <ProjectTab showFeedback={showFeedback} onRefreshCount={fetchSummaryCounts} />}
          {tab === 'dept'    && isSuperAdmin && <DeptTab    showFeedback={showFeedback} onRefreshCount={fetchSummaryCounts} />}
          {tab === 'section' && isSuperAdmin && <SectionTab showFeedback={showFeedback} />}
          {tab === 'course'  && isSuperAdmin && <CourseTab  showFeedback={showFeedback} onRefreshCount={fetchSummaryCounts} />}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 1. STAFF TAB (Employee Information Updating)
// ═══════════════════════════════════════════════════════════════════════════════
function StaffTab({ showFeedback, isSuperAdmin, onRefreshCount }) {
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [sections, setSections] = useState([]);
  const [roles, setRoles] = useState([]);
  const [salaryCodeList, setSalaryCodeList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyUserForm());

  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [newRoleId, setNewRoleId] = useState('');

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailUser, setDetailUser] = useState(null);

  useEffect(() => {
    load();
  }, []);

  function emptyUserForm() {
    return {
      employee_id: '',
      full_name: '',
      email: '',
      phone: '',
      designation: '',
      department_id: '',
      section_id: '',
      role_id: '',
      salary_cadre: 'MM 1-1',
      rank_level: 3,
      status: 'ACTIVE',
      reports_to_id: '',
      password: '',
    };
  }

  async function load() {
    setLoading(true);
    try {
      const [u, d, s, r, sc] = await Promise.all([
        api.get('/users'),
        api.get('/departments'),
        api.get('/sections'),
        api.get('/users/roles'),
        api.get('/salary-codes').catch(() => ({ data: [] })),
      ]);
      setUsers(u.data || []);
      setDepartments(d.data || []);
      setSections(s.data || []);
      setRoles(r.data || []);
      setSalaryCodeList(sc.data || []);
    } catch (err) {
      showFeedback('error', 'Failed to load staff directory: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingUser(null);
    setForm({
      employee_id: `SLITA-EMP-${Math.floor(100 + Math.random() * 900)}`,
      full_name: '',
      email: '',
      phone: '',
      designation: '',
      department_id: departments[0]?.id || '',
      section_id: '',
      role_id: roles.find((r) => r.name === 'STAFF')?.id || roles[0]?.id || '',
      salary_cadre: salaryCodeList[0]?.code || 'MM 1-1',
      rank_level: 3,
      status: 'ACTIVE',
      reports_to_id: '',
      password: '',
    });
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditingUser(u);
    setForm({
      employee_id: u.employee_id || '',
      full_name: u.full_name || '',
      email: u.email || '',
      phone: u.phone || '',
      designation: u.designation || '',
      department_id: u.department_id || '',
      section_id: u.section_id || '',
      role_id: u.role_id || '',
      salary_cadre: u.salary_cadre || 'MM 1-1',
      rank_level: u.rank_level || 3,
      status: u.status || 'ACTIVE',
      reports_to_id: u.reports_to_id || '',
      password: '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!/^[a-zA-Z0-9._%+-]+@slita\.ac\.lk$/i.test(form.email.trim())) {
      showFeedback('error', 'Institutional security rule: Official email must belong to domain @slita.ac.lk');
      return;
    }

    try {
      const payload = {
        ...form,
        department_id: form.department_id || null,
        section_id: form.section_id || null,
        reports_to_id: form.reports_to_id || null,
        rank_level: parseInt(form.rank_level, 10) || 3,
      };

      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        showFeedback('success', `Staff member '${form.full_name}' updated successfully.`);
      } else {
        await api.post('/users', payload);
        showFeedback('success', `Staff member '${form.full_name}' successfully onboarded.`);
      }
      setModalOpen(false);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleDelete(u) {
    if (!window.confirm(`Deactivate staff profile for "${u.full_name}" (${u.employee_id})?`)) return;
    try {
      await api.delete(`/users/${u.id}`);
      showFeedback('success', `Staff member '${u.full_name}' deactivated.`);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleViewDetail(id) {
    try {
      const res = await api.get(`/users/${id}`);
      setDetailUser(res.data);
      setDetailModalOpen(true);
    } catch (err) {
      showFeedback('error', err.message);
    }
  }

  async function handleSaveRole(e) {
    e.preventDefault();
    try {
      await api.patch(`/users/${roleTarget.id}/role`, { role_id: newRoleId });
      showFeedback('success', `Authority role updated for ${roleTarget.full_name}.`);
      setRoleModalOpen(false);
      load();
    } catch (err) {
      showFeedback('error', err.message);
    }
  }

  const filtered = users.filter((u) => {
    const q = searchTerm.toLowerCase();
    const matchS = !q || [u.full_name, u.email, u.employee_id, u.designation].some((v) => v?.toLowerCase().includes(q));
    const matchD = !selectedDept || u.department_id === selectedDept;
    const matchR = !selectedRole || u.role_id === selectedRole;
    const matchStatus = selectedStatus === 'ALL' || u.status === selectedStatus;
    return matchS && matchD && matchR && matchStatus;
  });

  return (
    <div className="space-y-4">
      {/* ── Search & Filter Controls ── */}
      <div className="flex flex-col lg:flex-row gap-3 items-center justify-between">
        <div className="flex-1 flex flex-col sm:flex-row gap-2.5 w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by staff name, ID, email, or designation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${inp} pl-9`}
            />
          </div>
          <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)} className={sel + ' sm:w-48'}>
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} – {d.name}
              </option>
            ))}
          </select>
          <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className={sel + ' sm:w-44'}>
            <option value="">All Authority Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.display_name}
              </option>
            ))}
          </select>
          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className={sel + ' sm:w-32'}>
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          <button onClick={load} className={btn.icon} title="Refresh Staff Directory">
            <RefreshCcw className="w-4 h-4" />
          </button>
          {isSuperAdmin && (
            <button onClick={openCreate} className={btn.primary}>
              <UserPlus className="w-4 h-4" /> Onboard Staff Member
            </button>
          )}
        </div>
      </div>

      {/* ── Staff Table ── */}
      {loading ? (
        <LoadingRow />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Department &amp; Section</th>
                <th className="py-3 px-4">Designation &amp; Cadre</th>
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">System Role</th>
                <th className="py-3 px-4">Workload</th>
                <th className="py-3 px-4">Status</th>
                {isSuperAdmin && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 9 : 8} className="py-12 text-center text-slate-400">
                    No staff members match the specified filters.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-xs">
                          {u.full_name?.charAt(0)}
                        </div>
                        <div>
                          <button
                            onClick={() => handleViewDetail(u.id)}
                            className="font-bold text-slate-900 hover:text-sky-600 transition-colors cursor-pointer text-left"
                          >
                            {u.full_name}
                          </button>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                            <Mail className="w-2.5 h-2.5" /> {u.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{u.employee_id}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{u.department_name || '—'}</div>
                      <div className="text-[10px] text-slate-400">{u.section_name || 'General Division'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{u.designation}</div>
                      <div className="text-[10px] text-slate-500 font-mono font-medium">{u.salary_cadre || 'Standard'}</div>
                      {u.supervisor_name && (
                        <div className="text-[10px] text-sky-700 font-medium flex items-center gap-1 mt-0.5">
                          <Shield className="w-2.5 h-2.5 text-sky-500 shrink-0" />
                          <span className="truncate max-w-[180px]">Reports to: <strong className="text-slate-700">{u.supervisor_name}</strong></span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Level {u.rank_level || 3}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <RoleBadge role={u.role_name} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <div className="w-12 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              u.total_workload_percentage > 90
                                ? 'bg-rose-500'
                                : u.total_workload_percentage > 60
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, u.total_workload_percentage || 0)}%` }}
                          />
                        </div>
                        <span className="font-semibold text-[11px] text-slate-700">
                          {u.total_workload_percentage || 0}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={u.status} />
                    </td>
                    {isSuperAdmin && (
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleViewDetail(u.id)}
                            className={btn.icon}
                            title="View Staff Profile & Workload"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                          </button>
                          <button
                            onClick={() => {
                              setRoleTarget(u);
                              setNewRoleId(u.role_id);
                              setRoleModalOpen(true);
                            }}
                            className={btn.icon}
                            title="Modify System Authority Role"
                          >
                            <Key className="w-3.5 h-3.5 text-amber-600" />
                          </button>
                          <button
                            onClick={() => openEdit(u)}
                            className={btn.icon}
                            title="Update Staff Information"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-sky-600" />
                          </button>
                          <button
                            onClick={() => handleDelete(u)}
                            className={btn.danger}
                            title="Deactivate Staff Account"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal: Update / Onboard Staff ── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Update Employee: ${editingUser.full_name}` : 'Onboard New Staff Member'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="bg-sky-50/60 p-3 rounded-xl border border-sky-200 text-sky-900 text-[11px]">
            {editingUser
              ? 'Super Admin edit mode: updates to salary cadre, rank level, department, and role directly update the institutional database.'
              : 'New employee onboarding: enter official details. Email must belong to the @slita.ac.lk institutional domain.'}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Employee ID" required>
              <input
                required
                value={form.employee_id}
                onChange={(e) => setForm({ ...form, employee_id: e.target.value.toUpperCase() })}
                className={inp}
                placeholder="e.g. SLITA-EMP-102"
              />
            </Field>

            <Field label="Official Email Address" required>
              <input
                type="email"
                required
                placeholder="officer.name@slita.ac.lk"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value.toLowerCase() })}
                className={inp}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full Name" required>
              <input
                required
                placeholder="e.g. Dr. Chandani Jayasinghe"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="Designation" required>
              <input
                required
                placeholder="e.g. Director (Training & Technical)"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Salary Cadre Code (MSD Scheme of Recruitment)">
              <select
                value={form.salary_cadre}
                onChange={(e) => setForm({ ...form, salary_cadre: e.target.value })}
                className={sel}
              >
                <option value="">— Select Official Salary Code —</option>
                {salaryCodeList.length > 0 ? (
                  salaryCodeList
                    .filter((sc) => sc.is_active)
                    .map((sc) => (
                      <option key={sc.id} value={sc.code}>
                        {sc.code} — {sc.title}
                      </option>
                    ))
                ) : (
                  <>
                    <option value="HM 1-3">HM 1-3 — Executive Management</option>
                    <option value="MM 1-2">MM 1-2 — Senior Management</option>
                    <option value="JM 1-2">JM 1-2 — Technical / Academic</option>
                    <option value="MA 1-3">MA 1-3 — Operational Support</option>
                    <option value="PL 1-3">PL 1-3 — Primary Level</option>
                  </>
                )}
              </select>
            </Field>

            <Field label="Hierarchy Rank Level (1 - 10)" required>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={form.rank_level}
                  onChange={(e) => setForm({ ...form, rank_level: parseInt(e.target.value, 10) })}
                  className="flex-1 accent-sky-600"
                />
                <span className="w-12 px-2 py-1 text-center font-bold text-sky-800 bg-sky-100 rounded border border-sky-300">
                  L{form.rank_level}
                </span>
              </div>
            </Field>
          </div>

          <Field label="Immediate Supervisor (Reporting Authority)">
            <select
              value={form.reports_to_id}
              onChange={(e) => setForm({ ...form, reports_to_id: e.target.value })}
              className={sel}
            >
              <option value="">— No Supervisor (Top-Level / Apex Post) —</option>
              {users
                .filter((u) => !editingUser || u.id !== editingUser.id)
                .sort((a, b) => (b.rank_level || 0) - (a.rank_level || 0))
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} — {u.designation} ({u.employee_id})
                  </option>
                ))}
            </select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Department">
              <select
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value, section_id: '' })}
                className={sel}
              >
                <option value="">— Executive Suite / Apex —</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Section (Dynamic Division)">
              <select
                value={form.section_id}
                onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                className={sel}
              >
                <option value="">— General Department Division —</option>
                {sections
                  .filter((s) => !form.department_id || s.department_id === form.department_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Phone Contact">
              <input
                placeholder="+94 77 123 4567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="System Authority Role" required>
              <select
                required
                value={form.role_id}
                onChange={(e) => setForm({ ...form, role_id: e.target.value })}
                className={sel}
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.display_name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Account Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={sel}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </Field>
          </div>

          <Field label={editingUser ? "Reset Password (leave empty to keep unchanged)" : "Temporary Password"}>
            <input
              type="password"
              placeholder={editingUser ? "••••••••" : "Password123!"}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={inp}
            />
          </Field>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button type="button" onClick={() => setModalOpen(false)} className={btn.secondary}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              <Check className="w-3.5 h-3.5" /> {editingUser ? 'Save Employee Updates' : 'Complete Onboarding'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: Modify Role ── */}
      <Modal
        isOpen={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        title={`Change Authority Role: ${roleTarget?.full_name}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveRole} className="space-y-3 text-xs">
          <p className="text-slate-500">
            Select the institutional security role. This takes effect immediately across all SIS subsystems.
          </p>
          <div className="space-y-2">
            {roles.map((r) => (
              <label
                key={r.id}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  newRoleId === r.id
                    ? 'border-sky-500 bg-sky-50/60 ring-2 ring-sky-400/30'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="roleSelect"
                  value={r.id}
                  checked={newRoleId === r.id}
                  onChange={(e) => setNewRoleId(e.target.value)}
                  className="mt-1 text-sky-600 focus:ring-sky-500"
                />
                <div>
                  <div className="font-bold text-slate-900">{r.display_name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{r.description}</div>
                </div>
              </label>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button type="button" onClick={() => setRoleModalOpen(false)} className={btn.secondary}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              Confirm Role Change
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Modal: View Staff Profile & Assigned Projects ── */}
      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title={`Officer Profile: ${detailUser?.full_name}`}
        maxWidth="max-w-lg"
      >
        {detailUser && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <h4 className="text-sm font-bold text-slate-900">{detailUser.full_name}</h4>
                <p className="text-slate-600 font-medium">{detailUser.designation} • {detailUser.employee_id}</p>
                <p className="text-[11px] text-slate-400 mt-0.5 font-mono">{detailUser.email}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Dept: <strong>{detailUser.department_name || 'Executive'}</strong> • Section: <strong>{detailUser.section_name || 'General'}</strong>
                </p>
              </div>
              <div className="text-right">
                <span className="block text-[10px] text-slate-400 uppercase font-semibold">Total Workload</span>
                <span className="text-2xl font-black text-sky-700">{detailUser.total_workload_percentage}%</span>
              </div>
            </div>

            <div>
              <h5 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                <FolderGit2 className="w-4 h-4 text-sky-600" /> Active Strategic Projects ({detailUser.assigned_projects?.length || 0})
              </h5>
              {detailUser.assigned_projects?.length === 0 ? (
                <p className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 text-center">
                  No active project assignments.
                </p>
              ) : (
                <div className="space-y-2">
                  {detailUser.assigned_projects?.map((prj) => (
                    <div key={prj.id} className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded text-[10px] border border-sky-200">
                            {prj.code}
                          </span>
                          <span className="font-semibold text-slate-900">{prj.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">Role: {prj.role_in_project}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-slate-900">{prj.allocation_percentage}%</span>
                        <span className="block text-[10px] text-slate-400">Allocated</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button onClick={() => setDetailModalOpen(false)} className={btn.primary}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2. PROJECT TAB (Projects Updating & Management)
// ═══════════════════════════════════════════════════════════════════════════════
function ProjectTab({ showFeedback, onRefreshCount }) {
  const [projects, setProjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [sections, setSections] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());

  function emptyForm() {
    return {
      code: '',
      title: '',
      description: '',
      department_id: '',
      section_id: '',
      lead_id: '',
      priority: 'MEDIUM',
      status: 'PLANNING',
      start_date: new Date().toISOString().slice(0, 10),
      target_completion_date: '',
      completion_percentage: 0,
      allocated_budget: '',
      spent_budget: 0,
    };
  }

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [p, d, s, u] = await Promise.all([
        api.get('/projects'),
        api.get('/departments'),
        api.get('/sections'),
        api.get('/users?status=ACTIVE'),
      ]);
      setProjects(p.data || []);
      setDepartments(d.data || []);
      setSections(s.data || []);
      setUsers(u.data || []);
    } catch (err) {
      showFeedback('error', 'Failed to load projects: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({
      ...emptyForm(),
      code: `PRJ-${new Date().getFullYear()}-${Math.floor(10 + Math.random() * 90)}`,
      department_id: departments[0]?.id || '',
      lead_id: users[0]?.id || '',
    });
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    setForm({
      code: p.code || '',
      title: p.title || '',
      description: p.description || '',
      department_id: p.department_id || '',
      section_id: p.section_id || '',
      lead_id: p.lead_id || '',
      priority: p.priority || 'MEDIUM',
      status: p.status || 'PLANNING',
      start_date: p.start_date ? p.start_date.slice(0, 10) : '',
      target_completion_date: p.target_completion_date ? p.target_completion_date.slice(0, 10) : '',
      completion_percentage: p.completion_percentage || 0,
      allocated_budget: p.allocated_budget || '',
      spent_budget: p.spent_budget || 0,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const payload = {
      ...form,
      department_id: form.department_id || null,
      section_id: form.section_id || null,
      lead_id: form.lead_id || null,
      completion_percentage: parseInt(form.completion_percentage, 10) || 0,
      allocated_budget: form.allocated_budget ? parseFloat(form.allocated_budget) : 0,
      spent_budget: form.spent_budget ? parseFloat(form.spent_budget) : 0,
    };

    try {
      if (editing) {
        await api.put(`/projects/${editing.id}`, payload);
        showFeedback('success', `Project '${form.title}' updated successfully.`);
      } else {
        await api.post('/projects', payload);
        showFeedback('success', `Project '${form.title}' created and registered.`);
      }
      setModalOpen(false);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleDelete(p) {
    if (!window.confirm(`Permanently remove project "${p.title}" (${p.code})?`)) return;
    try {
      await api.delete(`/projects/${p.id}`);
      showFeedback('success', `Project '${p.title}' deleted from portfolio.`);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  const filtered = projects.filter((p) => {
    const q = search.toLowerCase();
    const matchS = !q || p.title?.toLowerCase().includes(q) || p.code?.toLowerCase().includes(q) || p.lead_name?.toLowerCase().includes(q);
    const matchD = !filterDept || p.department_id === filterDept;
    const matchStatus = !filterStatus || p.status === filterStatus;
    const matchPriority = !filterPriority || p.priority === filterPriority;
    return matchS && matchD && matchStatus && matchPriority;
  });

  return (
    <div className="space-y-4">
      {/* ── Controls ── */}
      <div className="flex flex-col lg:flex-row gap-3 items-center justify-between">
        <div className="flex-1 flex flex-col sm:flex-row gap-2.5 w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search projects by title, code, or lead..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inp} pl-9`}
            />
          </div>
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className={sel + ' sm:w-48'}>
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={sel + ' sm:w-36'}>
            <option value="">All Statuses</option>
            <option value="PLANNING">Planning</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className={sel + ' sm:w-32'}>
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          <button onClick={load} className={btn.icon} title="Refresh Projects">
            <RefreshCcw className="w-4 h-4" />
          </button>
          <button onClick={openCreate} className={btn.primary}>
            <Plus className="w-4 h-4" /> Add Project
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      {loading ? (
        <LoadingRow />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Project Code &amp; Title</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Project Lead</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Progress</th>
                <th className="py-3 px-4">Budget &amp; Spend</th>
                <th className="py-3 px-4">Target Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No institutional projects found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const alloc = Number(p.allocated_budget || 0);
                  const spent = Number(p.spent_budget || 0);
                  const pctSpent = alloc > 0 ? Math.round((spent / alloc) * 100) : 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded text-[10px] border border-sky-200">
                            {p.code}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900">{p.title}</div>
                        {p.description && (
                          <div className="text-[10px] text-slate-400 truncate max-w-xs">{p.description}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{p.department_name || '—'}</div>
                        <div className="text-[10px] text-slate-400">{p.section_name || 'Departmental Project'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-800">{p.lead_name || '—'}</div>
                        <div className="text-[10px] text-slate-400">{p.lead_designation || 'Project Lead'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <PriorityBadge priority={p.priority} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-sky-500 rounded-full"
                              style={{ width: `${p.completion_percentage || 0}%` }}
                            />
                          </div>
                          <span className="font-bold text-slate-800">{p.completion_percentage || 0}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">
                          {alloc ? `Rs. ${alloc.toLocaleString()}` : 'Rs. 0'}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Spent: Rs. {spent.toLocaleString()} ({pctSpent}%)
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                        {p.target_completion_date ? p.target_completion_date.slice(0, 10) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEdit(p)}
                            className={btn.icon}
                            title="Update Project Details"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-sky-600" />
                          </button>
                          <button
                            onClick={() => handleDelete(p)}
                            className={btn.danger}
                            title="Delete Project"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal: Update / Create Project ── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update Project: ${editing.code}` : 'Register Strategic Project'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Project Code" required>
              <input
                required
                placeholder="e.g. PRJ-PL-2026-01"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className={inp}
              />
            </Field>

            <Field label="Project Title" required>
              <input
                required
                placeholder="e.g. National Apparel Automation Roadmap"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <Field label="Project Scope & Objectives">
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inp + ' resize-none'}
              placeholder="Strategic mandate, deliverables, and targets..."
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Lead Department" required>
              <select
                required
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value, section_id: '' })}
                className={sel}
              >
                <option value="">— Select Department —</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Section (Optional)">
              <select
                value={form.section_id}
                onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                className={sel}
              >
                <option value="">— General Department Level —</option>
                {sections
                  .filter((s) => !form.department_id || s.department_id === form.department_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Project Lead" required>
              <select
                required
                value={form.lead_id}
                onChange={(e) => setForm({ ...form, lead_id: e.target.value })}
                className={sel}
              >
                <option value="">— Select Staff Lead —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.designation})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Priority Level">
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className={sel}
              >
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </Field>

            <Field label="Project Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={sel}
              >
                <option value="PLANNING">Planning</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Start Date" required>
              <input
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="Target Completion Date" required>
              <input
                type="date"
                required
                value={form.target_completion_date}
                onChange={(e) => setForm({ ...form, target_completion_date: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label={`Completion Progress (${form.completion_percentage}%)`}>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={form.completion_percentage}
                  onChange={(e) => setForm({ ...form, completion_percentage: parseInt(e.target.value, 10) })}
                  className="flex-1 accent-sky-600"
                />
                <span className="w-12 px-1.5 py-1 text-center font-bold text-sky-800 bg-sky-50 rounded border border-sky-200">
                  {form.completion_percentage}%
                </span>
              </div>
            </Field>

            <Field label="Allocated Budget (LKR)">
              <input
                type="number"
                min="0"
                step="1000"
                placeholder="0"
                value={form.allocated_budget}
                onChange={(e) => setForm({ ...form, allocated_budget: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="Spent Budget (LKR)">
              <input
                type="number"
                min="0"
                step="1000"
                placeholder="0"
                value={form.spent_budget}
                onChange={(e) => setForm({ ...form, spent_budget: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button type="button" onClick={() => setModalOpen(false)} className={btn.secondary}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              <Check className="w-3.5 h-3.5" /> {editing ? 'Save Project Updates' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. DEPARTMENT TAB (Department & Wing Configuration)
// ═══════════════════════════════════════════════════════════════════════════════
function DeptTab({ showFeedback, onRefreshCount }) {
  const [departments, setDepartments] = useState([]);
  const [wings, setWings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyDeptForm());

  function emptyDeptForm() {
    return {
      code: '',
      name: '',
      description: '',
      wing_id: '',
      head_of_department_id: '',
      budget_allocated: '',
      is_active: true,
    };
  }

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [d, w, u] = await Promise.all([
        api.get('/departments'),
        api.get('/departments/wings'),
        api.get('/users?status=ACTIVE'),
      ]);
      setDepartments(d.data || []);
      setWings(w.data || []);
      setUsers(u.data || []);
    } catch (err) {
      showFeedback('error', 'Failed to load departments: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({
      ...emptyDeptForm(),
      wing_id: wings[0]?.id || '',
    });
    setModalOpen(true);
  }

  function openEdit(d) {
    setEditing(d);
    setForm({
      code: d.code || '',
      name: d.name || '',
      description: d.description || '',
      wing_id: d.wing_id || '',
      head_of_department_id: d.head_of_department_id || '',
      budget_allocated: d.budget_allocated || '',
      is_active: d.is_active !== undefined ? d.is_active : true,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const payload = {
      ...form,
      wing_id: form.wing_id || null,
      head_of_department_id: form.head_of_department_id || null,
      budget_allocated: form.budget_allocated ? parseFloat(form.budget_allocated) : 0,
    };

    try {
      if (editing) {
        await api.put(`/departments/${editing.id}`, payload);
        showFeedback('success', `Department '${form.name}' updated successfully.`);
      } else {
        await api.post('/departments', payload);
        showFeedback('success', `Department '${form.name}' created.`);
      }
      setModalOpen(false);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleDelete(d) {
    if (!window.confirm(`Delete department "${d.name}" (${d.code})? This will delete associated projects and cascade.`)) return;
    try {
      await api.delete(`/departments/${d.id}`);
      showFeedback('success', `Department '${d.name}' deleted.`);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500 font-medium">
          {departments.length} institutional departments configured across SLITA governance &amp; academic wings.
        </p>
        <div className="flex items-center gap-2">
          <button onClick={load} className={btn.icon} title="Refresh">
            <RefreshCcw className="w-4 h-4" />
          </button>
          <button onClick={openCreate} className={btn.primary}>
            <Plus className="w-4 h-4" /> Add Department
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingRow />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Department Name</th>
                <th className="py-3 px-4">Institutional Wing</th>
                <th className="py-3 px-4">Head of Department (HoD)</th>
                <th className="py-3 px-4">Sections</th>
                <th className="py-3 px-4">Staff</th>
                <th className="py-3 px-4">Budget (LKR)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No departments registered.
                  </td>
                </tr>
              ) : (
                departments.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-sky-700 bg-sky-50/30">
                      {d.code}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{d.name}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-xs">{d.description || '—'}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {d.wing_name || 'Apex / Board'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {d.head_name ? (
                        <div>
                          <div className="font-bold text-slate-800">{d.head_name}</div>
                          <div className="text-[10px] text-slate-400">{d.head_designation}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Not Assigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{d.sections_count || 0}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{d.staff_count || 0}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {d.budget_allocated ? `Rs. ${Number(d.budget_allocated).toLocaleString()}` : 'Rs. 0'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(d)}
                          className={btn.icon}
                          title="Update Department"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-sky-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(d)}
                          className={btn.danger}
                          title="Delete Department"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal: Update / Create Department ── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update Department: ${editing.name}` : 'Create Department'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Department Code" required>
              <input
                required
                placeholder="e.g. ENG"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className={inp}
              />
            </Field>

            <Field label="Department Name" required>
              <input
                required
                placeholder="e.g. Engineering Department"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Institutional Wing">
              <select
                value={form.wing_id}
                onChange={(e) => setForm({ ...form, wing_id: e.target.value })}
                className={sel}
              >
                <option value="">— Governance &amp; Board of Governors —</option>
                {wings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Head of Department (HoD)">
              <select
                value={form.head_of_department_id}
                onChange={(e) => setForm({ ...form, head_of_department_id: e.target.value })}
                className={sel}
              >
                <option value="">— Not Assigned —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.designation})
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Mandate &amp; Description">
            <textarea
              rows={2}
              placeholder="Primary institutional mandate, services, and responsibilities..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inp + ' resize-none'}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Budget Allocated (LKR)">
              <input
                type="number"
                min="0"
                step="1000"
                placeholder="0"
                value={form.budget_allocated}
                onChange={(e) => setForm({ ...form, budget_allocated: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="Active Department Status">
              <select
                value={form.is_active ? 'true' : 'false'}
                onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })}
                className={sel}
              >
                <option value="true">Active Operational</option>
                <option value="false">Inactive / Archived</option>
              </select>
            </Field>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button type="button" onClick={() => setModalOpen(false)} className={btn.secondary}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              <Check className="w-3.5 h-3.5" /> {editing ? 'Save Department Updates' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4. SECTION TAB (Sub-Department Units)
// ═══════════════════════════════════════════════════════════════════════════════
function SectionTab({ showFeedback }) {
  const [sections, setSections] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDept, setFilterDept] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());

  function emptyForm() {
    return { code: '', name: '', description: '', department_id: '', head_of_section_id: '', is_active: true };
  }

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [s, d, u] = await Promise.all([
        api.get('/sections'),
        api.get('/departments'),
        api.get('/users?status=ACTIVE'),
      ]);
      setSections(s.data || []);
      setDepartments(d.data || []);
      setUsers(u.data || []);
    } catch (err) {
      showFeedback('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm(), department_id: filterDept || departments[0]?.id || '' });
    setModalOpen(true);
  }

  function openEdit(s) {
    setEditing(s);
    setForm({
      code: s.code || '',
      name: s.name || '',
      description: s.description || '',
      department_id: s.department_id || '',
      head_of_section_id: s.head_of_section_id || '',
      is_active: s.is_active !== undefined ? s.is_active : true,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const payload = {
      ...form,
      head_of_section_id: form.head_of_section_id || null,
    };
    try {
      if (editing) {
        await api.put(`/sections/${editing.id}`, payload);
        showFeedback('success', `Section '${form.name}' updated.`);
      } else {
        await api.post('/sections', payload);
        showFeedback('success', `Section '${form.name}' created.`);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleDelete(s) {
    if (!window.confirm(`Delete section "${s.name}" (${s.code})?`)) return;
    try {
      await api.delete(`/sections/${s.id}`);
      showFeedback('success', `Section '${s.name}' deleted.`);
      load();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  const filtered = filterDept ? sections.filter((s) => s.department_id === filterDept) : sections;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className={sel + ' max-w-xs'}>
          <option value="">All Parent Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.code} – {d.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button onClick={load} className={btn.icon} title="Refresh">
            <RefreshCcw className="w-4 h-4" />
          </button>
          <button onClick={openCreate} className={btn.primary}>
            <Plus className="w-4 h-4" /> Add Section
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingRow />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Section Name</th>
                <th className="py-3 px-4">Parent Department</th>
                <th className="py-3 px-4">Head of Section</th>
                <th className="py-3 px-4">Staff Count</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No sections registered.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-indigo-700 bg-indigo-50/30">{s.code}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{s.name}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{s.department_name}</td>
                    <td className="py-3 px-4 text-slate-700">{s.head_name || <span className="text-slate-400 italic">None</span>}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{s.staff_count || 0}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openEdit(s)} className={btn.icon} title="Edit">
                          <Edit2 className="w-3.5 h-3.5 text-sky-600" />
                        </button>
                        <button onClick={() => handleDelete(s)} className={btn.danger} title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal: Update / Create Section ── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update Section: ${editing.name}` : 'Create Section'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Section Code" required>
              <input
                required
                placeholder="e.g. IT-UNIT"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className={inp}
              />
            </Field>

            <Field label="Section Name" required>
              <input
                required
                placeholder="e.g. Information Technology Unit"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Parent Department" required>
              <select
                required
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                className={sel}
              >
                <option value="">— Select Department —</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Head of Section">
              <select
                value={form.head_of_section_id}
                onChange={(e) => setForm({ ...form, head_of_section_id: e.target.value })}
                className={sel}
              >
                <option value="">— Not Assigned —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.designation})
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Description">
            <textarea
              rows={2}
              placeholder="Unit responsibilities..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inp + ' resize-none'}
            />
          </Field>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button type="button" onClick={() => setModalOpen(false)} className={btn.secondary}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              <Check className="w-3.5 h-3.5" /> {editing ? 'Save Changes' : 'Create Section'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// 5. COURSE TAB (Academic Diplomas, Courses & Revenue Management)
// ═══════════════════════════════════════════════════════════════════════════════
function CourseTab({ showFeedback, onRefreshCount }) {
  const [courses, setCourses] = useState([]);
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());

  function emptyForm() {
    return {
      code: '',
      title: '',
      description: '',
      department_id: '',
      coordinator_id: '',
      course_type: 'National Diploma',
      level: 'INTERMEDIATE',
      duration_hours: 60,
      max_participants: 30,
      enrolled_participants: 0,
      fee_per_participant: '',
      total_revenue: 0,
      status: 'PLANNED',
      start_date: '',
      end_date: '',
      venue: '',
    };
  }

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [c, u, d] = await Promise.all([
        api.get('/courses'),
        api.get('/users?status=ACTIVE'),
        api.get('/departments'),
      ]);
      setCourses(c.data || []);
      setUsers(u.data || []);
      setDepartments(d.data || []);
    } catch (err) {
      showFeedback('error', 'Failed to load courses: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm({
      ...emptyForm(),
      code: `CRS-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      department_id: departments[0]?.id || '',
      coordinator_id: users[0]?.id || '',
    });
    setModalOpen(true);
  }

  function openEdit(c) {
    setEditing(c);
    setForm({
      code: c.code || '',
      title: c.title || '',
      description: c.description || '',
      department_id: c.department_id || '',
      coordinator_id: c.coordinator_id || '',
      course_type: c.course_type || 'National Diploma',
      level: c.level || 'INTERMEDIATE',
      duration_hours: c.duration_hours || 60,
      max_participants: c.max_participants || 30,
      enrolled_participants: c.enrolled_participants || 0,
      fee_per_participant: c.fee_per_participant || '',
      total_revenue: c.total_revenue || 0,
      status: c.status || 'PLANNED',
      start_date: c.start_date ? c.start_date.slice(0, 10) : '',
      end_date: c.end_date ? c.end_date.slice(0, 10) : '',
      venue: c.venue || '',
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const fee = parseFloat(form.fee_per_participant) || 0;
    const enrolled = parseInt(form.enrolled_participants, 10) || 0;
    const calculatedRevenue = fee * enrolled;

    const payload = {
      ...form,
      department_id: form.department_id || null,
      coordinator_id: form.coordinator_id || null,
      duration_hours: parseInt(form.duration_hours, 10) || 0,
      max_participants: parseInt(form.max_participants, 10) || 30,
      enrolled_participants: enrolled,
      fee_per_participant: fee,
      total_revenue: form.total_revenue ? parseFloat(form.total_revenue) : calculatedRevenue,
    };

    try {
      if (editing) {
        await api.put(`/courses/${editing.id}`, payload);
        showFeedback('success', `Course '${form.title}' updated successfully.`);
      } else {
        await api.post('/courses', payload);
        showFeedback('success', `Course '${form.title}' created.`);
      }
      setModalOpen(false);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleDelete(c) {
    if (!window.confirm(`Permanently delete course "${c.title}" (${c.code})?`)) return;
    try {
      await api.delete(`/courses/${c.id}`);
      showFeedback('success', `Course '${c.title}' deleted successfully.`);
      load();
      if (onRefreshCount) onRefreshCount();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  const filtered = courses.filter((c) => {
    const q = search.toLowerCase();
    const matchS = !q || c.title?.toLowerCase().includes(q) || c.code?.toLowerCase().includes(q) || c.coordinator_name?.toLowerCase().includes(q);
    const matchD = !filterDept || c.department_id === filterDept;
    const matchStatus = !filterStatus || c.status === filterStatus;
    return matchS && matchD && matchStatus;
  });

  return (
    <div className="space-y-4">
      {/* ── Controls ── */}
      <div className="flex flex-col lg:flex-row gap-3 items-center justify-between">
        <div className="flex-1 flex flex-col sm:flex-row gap-2.5 w-full">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search courses by title, code, or coordinator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inp} pl-9`}
            />
          </div>
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className={sel + ' sm:w-48'}>
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={sel + ' sm:w-36'}>
            <option value="">All Statuses</option>
            <option value="PLANNED">Planned</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          <button onClick={load} className={btn.icon} title="Refresh Courses">
            <RefreshCcw className="w-4 h-4" />
          </button>
          <button onClick={openCreate} className={btn.primary}>
            <Plus className="w-4 h-4" /> Add Training Course
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      {loading ? (
        <LoadingRow />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Code &amp; Course Title</th>
                <th className="py-3 px-4">Type &amp; Level</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Coordinator</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Enrollment</th>
                <th className="py-3 px-4">Fee (LKR)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No training courses found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] inline-block border border-emerald-200 mb-0.5">
                        {c.code}
                      </div>
                      <div className="font-bold text-slate-900">{c.title}</div>
                      {c.venue && <div className="text-[10px] text-slate-400">Venue: {c.venue}</div>}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{c.course_type}</div>
                      <span className="text-[10px] text-slate-500 font-medium">{c.level}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{c.department_name}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800">{c.coordinator_name || '—'}</div>
                      <div className="text-[10px] text-slate-400">{c.coordinator_designation || 'Lecturer / Coordinator'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                      {c.duration_hours} hrs
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 font-bold text-slate-800">
                        <span>{c.enrolled_participants || 0}</span>
                        <span className="text-slate-400">/ {c.max_participants || 30}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-800">
                        {c.fee_per_participant ? `Rs. ${Number(c.fee_per_participant).toLocaleString()}` : 'Free'}
                      </div>
                      <div className="text-[10px] text-emerald-600 font-semibold">
                        Rev: Rs. {Number(c.total_revenue || 0).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(c)}
                          className={btn.icon}
                          title="Update Course"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-sky-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(c)}
                          className={btn.danger}
                          title="Delete Course"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Modal: Update / Create Course ── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update Course: ${editing.code}` : 'Register Training Programme'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Course Code" required>
              <input
                required
                placeholder="e.g. ND-CAD-2026"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className={inp}
              />
            </Field>

            <Field label="Course Title" required>
              <input
                required
                placeholder="e.g. Advanced Apparel Pattern CAD & 3D Virtual Sampling"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <Field label="Course Description & Syllabus">
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inp + ' resize-none'}
              placeholder="Course objectives, target industrial audience, modules..."
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Host Department" required>
              <select
                required
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                className={sel}
              >
                <option value="">— Select Department —</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Course Coordinator" required>
              <select
                required
                value={form.coordinator_id}
                onChange={(e) => setForm({ ...form, coordinator_id: e.target.value })}
                className={sel}
              >
                <option value="">— Select Academic Coordinator —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.designation})
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Course Type">
              <select
                value={form.course_type}
                onChange={(e) => setForm({ ...form, course_type: e.target.value })}
                className={sel}
              >
                <option value="National Diploma">National Diploma</option>
                <option value="Higher Diploma">Higher Diploma</option>
                <option value="Certificate Course">Certificate Course</option>
                <option value="Short Course">Short Course</option>
                <option value="Industry Workshop">Industry Workshop</option>
                <option value="Corporate Seminar">Corporate Seminar</option>
              </select>
            </Field>

            <Field label="Difficulty Level">
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className={sel}
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
                <option value="EXECUTIVE">Executive</option>
              </select>
            </Field>

            <Field label="Course Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={sel}
              >
                <option value="PLANNED">Planned</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Duration in Hours" required>
              <input
                type="number"
                min="1"
                required
                value={form.duration_hours}
                onChange={(e) => setForm({ ...form, duration_hours: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="Max Participant Capacity">
              <input
                type="number"
                min="1"
                value={form.max_participants}
                onChange={(e) => setForm({ ...form, max_participants: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="Enrolled Participants">
              <input
                type="number"
                min="0"
                value={form.enrolled_participants}
                onChange={(e) => setForm({ ...form, enrolled_participants: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Fee per Participant (LKR)">
              <input
                type="number"
                min="0"
                step="500"
                placeholder="0"
                value={form.fee_per_participant}
                onChange={(e) => setForm({ ...form, fee_per_participant: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="Start Date">
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className={inp}
              />
            </Field>

            <Field label="End Date">
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className={inp}
              />
            </Field>
          </div>

          <Field label="Venue / Location">
            <input
              placeholder="e.g. SLITA Main CAD/CAM Lab, Ratmalana"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className={inp}
            />
          </Field>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button type="button" onClick={() => setModalOpen(false)} className={btn.secondary}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              <Check className="w-3.5 h-3.5" /> {editing ? 'Save Course Updates' : 'Register Course'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default UserManagement;
