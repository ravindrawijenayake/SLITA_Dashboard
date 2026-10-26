import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import {
  FolderKanban,
  Plus,
  Edit2,
  Trash2,
  Users,
  Search,
  Filter,
  CheckCircle,
  AlertCircle,
  Calendar,
  Coins,
  ArrowRight,
  UserPlus,
  UserMinus,
  Sparkles,
} from 'lucide-react';

export function ProjectPortfolio() {
  const { isSuperAdmin, isExecutive, isDeptHead } = useAuth();
  const [projects, setProjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [sections, setSections] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  // Modals
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [projectForm, setProjectForm] = useState({
    code: '',
    title: '',
    description: '',
    department_id: '',
    section_id: '',
    lead_id: '',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    start_date: new Date().toISOString().split('T')[0],
    target_completion_date: '',
    completion_percentage: 0,
    allocated_budget: '',
    spent_budget: '',
  });

  // Resource Allocation Modal
  const [allocationModalOpen, setAllocationModalOpen] = useState(false);
  const [activeProject, setActiveProject] = useState(null);
  const [memberForm, setMemberForm] = useState({
    user_id: '',
    role_in_project: '',
    allocation_percentage: 50,
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [pRes, dRes, sRes, uRes] = await Promise.all([
        api.get('/projects'),
        api.get('/departments'),
        api.get('/sections'),
        api.get('/users?status=ACTIVE'),
      ]);
      setProjects(pRes.data);
      setDepartments(dRes.data);
      setSections(sRes.data);
      setUsers(uRes.data);
    } catch (err) {
      showFeedback('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  function showFeedback(type, message) {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  }

  function handleOpenCreate() {
    setEditingProject(null);
    setProjectForm({
      code: `PRJ-2026-${departments[0]?.code || 'SL'}${Math.floor(10 + Math.random() * 90)}`,
      title: '',
      description: '',
      department_id: departments[0]?.id || '',
      section_id: '',
      lead_id: users[0]?.id || '',
      priority: 'MEDIUM',
      status: 'PLANNING',
      start_date: new Date().toISOString().split('T')[0],
      target_completion_date: '2026-12-31',
      completion_percentage: 0,
      allocated_budget: '5000000',
      spent_budget: '0',
    });
    setProjectModalOpen(true);
  }

  function handleOpenEdit(prj) {
    setEditingProject(prj);
    setProjectForm({
      code: prj.code,
      title: prj.title,
      description: prj.description || '',
      department_id: prj.department_id,
      section_id: prj.section_id || '',
      lead_id: prj.lead_id,
      priority: prj.priority,
      status: prj.status,
      start_date: prj.start_date?.split('T')[0] || '',
      target_completion_date: prj.target_completion_date?.split('T')[0] || '',
      completion_percentage: prj.completion_percentage,
      allocated_budget: prj.allocated_budget || '',
      spent_budget: prj.spent_budget || '',
    });
    setProjectModalOpen(true);
  }

  async function handleSaveProject(e) {
    e.preventDefault();
    try {
      if (editingProject) {
        await api.put(`/projects/${editingProject.id}`, projectForm);
        showFeedback('success', `Project '${projectForm.title}' updated successfully.`);
      } else {
        await api.post('/projects', projectForm);
        showFeedback('success', `New Project '${projectForm.title}' registered.`);
      }
      setProjectModalOpen(false);
      loadData();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleDeleteProject(prj) {
    if (!window.confirm(`Delete Project: "${prj.title}" (${prj.code})?`)) return;

    try {
      await api.delete(`/projects/${prj.id}`);
      showFeedback('success', `Project '${prj.title}' removed from portfolio.`);
      loadData();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  // --- Resource Allocation Methods ---
  async function handleOpenAllocation(prj) {
    try {
      const res = await api.get(`/projects/${prj.id}`);
      setActiveProject(res.data);
      setMemberForm({
        user_id: users[0]?.id || '',
        role_in_project: 'Technical Specialist',
        allocation_percentage: 50,
      });
      setAllocationModalOpen(true);
    } catch (err) {
      showFeedback('error', 'Failed to retrieve project roster: ' + err.message);
    }
  }

  async function handleAssignMember(e) {
    e.preventDefault();
    try {
      await api.post(`/projects/${activeProject.id}/members`, memberForm);
      showFeedback('success', 'Staff resource allocated successfully.');
      const res = await api.get(`/projects/${activeProject.id}`);
      setActiveProject(res.data);
      loadData();
    } catch (err) {
      showFeedback('error', err.message);
    }
  }

  async function handleRemoveMember(userId) {
    try {
      await api.delete(`/projects/${activeProject.id}/members/${userId}`);
      showFeedback('success', 'Staff resource unassigned from project.');
      const res = await api.get(`/projects/${activeProject.id}`);
      setActiveProject(res.data);
      loadData();
    } catch (err) {
      showFeedback('error', err.message);
    }
  }

  function formatCurrency(val) {
    if (!val) return 'Rs. 0';
    return `Rs. ${(parseFloat(val) / 1000000).toFixed(2)}M`;
  }

  // Filter projects
  const filteredProjects = projects.filter((p) => {
    const matchSearch =
      !searchTerm ||
      p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchStatus = !statusFilter || p.status === statusFilter;
    const matchPriority = !priorityFilter || p.priority === priorityFilter;
    const matchDept = !deptFilter || p.department_id === deptFilter;

    return matchSearch && matchStatus && matchPriority && matchDept;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Project Portfolio & Milestone Tracking</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Active Portfolio
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Track strategic initiatives, adjust progress velocity, and dynamically allocate staff resources across SLITA divisions.
          </p>
        </div>

        {(isSuperAdmin || isExecutive || isDeptHead) && (
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create Strategic Project
          </button>
        )}
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search projects by code, title, or keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 text-xs focus:outline-sky-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-sky-500 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="PLANNING">Planning</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="REVIEW">Review</option>
            <option value="COMPLETED">Completed</option>
            <option value="ON_HOLD">On Hold</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-sky-500 bg-white"
          >
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs focus:outline-sky-500 bg-white"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredProjects.map((prj) => (
          <div
            key={prj.id}
            className="bg-white rounded-xl border border-slate-200/90 hover:border-sky-300 hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
          >
            {/* Top Bar */}
            <div className="p-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                  {prj.code}
                </span>
                <div className="flex items-center gap-1.5">
                  <PriorityBadge priority={prj.priority} />
                  <StatusBadge status={prj.status} />
                </div>
              </div>

              <h3 className="text-sm font-bold text-slate-900 line-clamp-2 mb-1.5">{prj.title}</h3>
              <p className="text-xs text-slate-500 line-clamp-3 mb-4">{prj.description}</p>

              {/* Progress Slider Display */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500 font-medium">Completion Progress</span>
                  <span className="font-bold text-slate-900">{prj.completion_percentage}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      prj.completion_percentage > 70
                        ? 'bg-emerald-500'
                        : prj.completion_percentage > 40
                        ? 'bg-sky-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${prj.completion_percentage}%` }}
                  />
                </div>
              </div>

              {/* Department & Lead */}
              <div className="space-y-1.5 pt-3 border-t border-slate-100 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Department:</span>
                  <strong className="text-slate-800 font-medium">{prj.department_name}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Lead Officer:</span>
                  <strong className="text-slate-800 font-medium">{prj.lead_name}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Target Date:</span>
                  <strong className="text-slate-800 font-medium">{prj.target_completion_date?.split('T')[0]}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Budget:</span>
                  <strong className="text-slate-800 font-medium">
                    {formatCurrency(prj.spent_budget)} / {formatCurrency(prj.allocated_budget)}
                  </strong>
                </div>
              </div>
            </div>

            {/* Bottom Actions Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
              <button
                onClick={() => handleOpenAllocation(prj)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold border border-sky-200 transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                Staff Allocation ({prj.team_members_count})
              </button>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEdit(prj)}
                  className="p-1.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                  title="Edit Project"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                {isSuperAdmin && (
                  <button
                    onClick={() => handleDeleteProject(prj)}
                    className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete Project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* --- Create / Edit Project Modal --- */}
      <Modal
        isOpen={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title={editingProject ? `Edit Project: ${editingProject.code}` : 'Register Strategic Institutional Project'}
      >
        <form onSubmit={handleSaveProject} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Project Identifier *</label>
              <input
                type="text"
                required
                value={projectForm.code}
                onChange={(e) => setProjectForm({ ...projectForm, code: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Priority Classification *</label>
              <select
                value={projectForm.priority}
                onChange={(e) => setProjectForm({ ...projectForm, priority: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs font-semibold"
              >
                <option value="CRITICAL">Critical (National Impact)</option>
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Project Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. ISO 17025 Flammability Testing Expansion"
              value={projectForm.title}
              onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Scope & Description</label>
            <textarea
              rows={2}
              placeholder="Project mandate and key expected deliverables..."
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sponsoring Department *</label>
              <select
                required
                value={projectForm.department_id}
                onChange={(e) => setProjectForm({ ...projectForm, department_id: e.target.value, section_id: '' })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Executing Section</label>
              <select
                value={projectForm.section_id}
                onChange={(e) => setProjectForm({ ...projectForm, section_id: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              >
                <option value="">General Department Initiative</option>
                {sections
                  .filter((s) => !projectForm.department_id || s.department_id === projectForm.department_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lead Officer / Investigator *</label>
              <select
                required
                value={projectForm.lead_id}
                onChange={(e) => setProjectForm({ ...projectForm, lead_id: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.designation})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Execution Status *</label>
              <select
                value={projectForm.status}
                onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs font-semibold"
              >
                <option value="PLANNING">Planning</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="REVIEW">Review</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Start Date *</label>
              <input
                type="date"
                required
                value={projectForm.start_date}
                onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Target Completion Date *</label>
              <input
                type="date"
                required
                value={projectForm.target_completion_date}
                onChange={(e) => setProjectForm({ ...projectForm, target_completion_date: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-700">Completion Percentage: {projectForm.completion_percentage}%</label>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={projectForm.completion_percentage}
              onChange={(e) => setProjectForm({ ...projectForm, completion_percentage: parseInt(e.target.value, 10) })}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Allocated Budget (LKR)</label>
              <input
                type="number"
                placeholder="e.g. 5000000"
                value={projectForm.allocated_budget}
                onChange={(e) => setProjectForm({ ...projectForm, allocated_budget: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Spent Budget to Date (LKR)</label>
              <input
                type="number"
                placeholder="e.g. 1500000"
                value={projectForm.spent_budget}
                onChange={(e) => setProjectForm({ ...projectForm, spent_budget: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setProjectModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold transition-colors shadow-xs"
            >
              {editingProject ? 'Save Project Details' : 'Register Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* --- Resource Allocation Slide-over / Modal --- */}
      <Modal
        isOpen={allocationModalOpen}
        onClose={() => setAllocationModalOpen(false)}
        title={`Staff Resource Allocation: ${activeProject?.title}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5 text-xs">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
            <div>
              <span className="font-mono text-sky-700 font-bold">{activeProject?.code}</span>
              <p className="font-semibold text-slate-800">{activeProject?.department_name} &bull; Lead: {activeProject?.lead_name}</p>
            </div>
            <div className="text-right">
              <span className="text-slate-500">Allocated Staff:</span>
              <span className="font-bold text-slate-900 ml-1">{activeProject?.members?.length || 0} Members</span>
            </div>
          </div>

          {/* Existing Roster */}
          <div>
            <h4 className="font-bold text-slate-900 mb-2">Current Project Team Roster</h4>
            <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100">
              {activeProject?.members?.map((m) => (
                <div key={m.assignment_id} className="p-3 bg-white flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{m.full_name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({m.employee_id})</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Role in Project: <strong className="text-slate-700">{m.role_in_project}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="font-bold text-sky-700 text-sm">{m.allocation_percentage}%</span>
                      <span className="block text-[10px] text-slate-400">Workload</span>
                    </div>
                    <button
                      onClick={() => handleRemoveMember(m.user_id)}
                      className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Unassign Resource"
                    >
                      <UserMinus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add / Reallocate Resource Form */}
          <form onSubmit={handleAssignMember} className="p-4 rounded-xl border border-sky-100 bg-sky-50/50 space-y-3">
            <h5 className="font-bold text-sky-950 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-sky-600" />
              Assign / Reallocate Staff Member
            </h5>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Staff Member *</label>
                <select
                  required
                  value={memberForm.user_id}
                  onChange={(e) => setMemberForm({ ...memberForm, user_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} - {u.designation} ({u.employee_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Role in Project *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lead Analyst, Testing Specialist"
                  value={memberForm.role_in_project}
                  onChange={(e) => setMemberForm({ ...memberForm, role_in_project: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">Time Allocation: {memberForm.allocation_percentage}% Workload</label>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={memberForm.allocation_percentage}
                onChange={(e) => setMemberForm({ ...memberForm, allocation_percentage: parseInt(e.target.value, 10) })}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs shadow-xs"
              >
                Assign Resource to Project
              </button>
            </div>
          </form>

          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              onClick={() => setAllocationModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-slate-800 text-white font-semibold text-xs"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
