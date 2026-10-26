import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import {
  Building2,
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle,
  Coins,
  Users,
  FolderKanban,
  ShieldAlert,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export function OrganizationManager() {
  const { isSuperAdmin, switchProfile } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  // Department Modal States
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({
    code: '',
    name: '',
    description: '',
    budget_allocated: '',
    head_of_department_id: '',
  });

  // Section Modal States
  const [secModalOpen, setSecModalOpen] = useState(false);
  const [targetDeptId, setTargetDeptId] = useState(null);
  const [editingSec, setEditingSec] = useState(null);
  const [secForm, setSecForm] = useState({
    code: '',
    name: '',
    description: '',
    head_of_section_id: '',
  });

  // Expanded Department View
  const [expandedDeptId, setExpandedDeptId] = useState(null);
  const [expandedDeptDetails, setExpandedDeptDetails] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [deptRes, usersRes] = await Promise.all([
        api.get('/departments'),
        api.get('/users?status=ACTIVE'),
      ]);
      setDepartments(deptRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      showFeedback('error', err.message);
    } finally {
      setLoading(false);
    }
  }

  async function viewDepartmentDetails(id) {
    if (expandedDeptId === id) {
      setExpandedDeptId(null);
      setExpandedDeptDetails(null);
      return;
    }
    try {
      const res = await api.get(`/departments/${id}`);
      setExpandedDeptId(id);
      setExpandedDeptDetails(res.data);
    } catch (err) {
      showFeedback('error', 'Failed to retrieve department sections: ' + err.message);
    }
  }

  function showFeedback(type, message) {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  }

  // --- Department Actions ---
  function handleOpenCreateDept() {
    setEditingDept(null);
    setDeptForm({
      code: '',
      name: '',
      description: '',
      budget_allocated: '',
      head_of_department_id: '',
    });
    setDeptModalOpen(true);
  }

  function handleOpenEditDept(dept) {
    setEditingDept(dept);
    setDeptForm({
      code: dept.code,
      name: dept.name,
      description: dept.description || '',
      budget_allocated: dept.budget_allocated || '',
      head_of_department_id: dept.head_of_department_id || '',
    });
    setDeptModalOpen(true);
  }

  async function handleSaveDept(e) {
    e.preventDefault();
    try {
      if (editingDept) {
        await api.put(`/departments/${editingDept.id}`, deptForm);
        showFeedback('success', `Department '${deptForm.name}' updated successfully.`);
      } else {
        await api.post('/departments', deptForm);
        showFeedback('success', `New Department '${deptForm.name}' dynamically created.`);
      }
      setDeptModalOpen(false);
      loadData();
      if (expandedDeptId === editingDept?.id) {
        viewDepartmentDetails(editingDept.id);
      }
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleDeleteDept(dept) {
    const confirmMessage = `Are you sure you want to delete Department: "${dept.name}" (${dept.code})? All configuration will be removed from the PostgreSQL database.`;
    if (!window.confirm(confirmMessage)) return;

    try {
      await api.delete(`/departments/${dept.id}`);
      showFeedback('success', `Department '${dept.name}' deleted successfully.`);
      if (expandedDeptId === dept.id) {
        setExpandedDeptId(null);
        setExpandedDeptDetails(null);
      }
      loadData();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  // --- Section Actions ---
  function handleOpenCreateSec(deptId) {
    setTargetDeptId(deptId);
    setEditingSec(null);
    setSecForm({
      code: '',
      name: '',
      description: '',
      head_of_section_id: '',
    });
    setSecModalOpen(true);
  }

  function handleOpenEditSec(sec) {
    setTargetDeptId(sec.department_id);
    setEditingSec(sec);
    setSecForm({
      code: sec.code,
      name: sec.name,
      description: sec.description || '',
      head_of_section_id: sec.head_of_section_id || '',
    });
    setSecModalOpen(true);
  }

  async function handleSaveSec(e) {
    e.preventDefault();
    try {
      if (editingSec) {
        await api.put(`/sections/${editingSec.id}`, {
          ...secForm,
          department_id: targetDeptId,
        });
        showFeedback('success', `Section '${secForm.name}' updated.`);
      } else {
        await api.post('/sections', {
          ...secForm,
          department_id: targetDeptId,
        });
        showFeedback('success', `Section '${secForm.name}' created under department.`);
      }
      setSecModalOpen(false);
      loadData();
      if (expandedDeptId === targetDeptId) {
        viewDepartmentDetails(targetDeptId);
      }
    } catch (err) {
      showFeedback('error', err.message);
    }
  }

  async function handleDeleteSec(sec) {
    if (!window.confirm(`Delete Section "${sec.name}" (${sec.code})?`)) return;

    try {
      await api.delete(`/sections/${sec.id}`);
      showFeedback('success', `Section '${sec.name}' deleted.`);
      loadData();
      if (expandedDeptId === sec.department_id) {
        viewDepartmentDetails(sec.department_id);
      }
    } catch (err) {
      showFeedback('error', err.message);
    }
  }

  function formatCurrency(val) {
    if (!val) return 'Rs. 0';
    return `Rs. ${(parseFloat(val) / 1000000).toFixed(2)}M`;
  }

  return (
    <div className="space-y-6">
      {/* Super Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200/90 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900">Dynamic Organization Architect</h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Super Admin Control
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dynamically configure institutional Departments and Sections in PostgreSQL with zero backend code alterations.
          </p>
        </div>

        {isSuperAdmin ? (
          <button
            onClick={handleOpenCreateDept}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add New Department
          </button>
        ) : (
          <button
            onClick={() => switchProfile('usr-dg')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs shadow-xs transition-colors shrink-0"
          >
            <ShieldAlert className="w-4 h-4" />
            Switch to Super Admin Mode
          </button>
        )}
      </div>

      {/* Non-admin alert */}
      {!isSuperAdmin && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>You are currently viewing in scoped staff mode. Modifying or deleting departments requires Super Admin authorization.</span>
          </div>
          <button
            onClick={() => switchProfile('usr-dg')}
            className="underline font-bold text-amber-950 shrink-0 ml-2"
          >
            Elevate to DG
          </button>
        </div>
      )}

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

      {/* Department Cards Grid */}
      <div className="space-y-4">
        {departments.map((dept) => {
          const isExpanded = expandedDeptId === dept.id;

          return (
            <div
              key={dept.id}
              className={`bg-white rounded-xl border transition-all ${
                isExpanded ? 'border-sky-400 shadow-md ring-1 ring-sky-200' : 'border-slate-200/90 shadow-xs'
              }`}
            >
              {/* Card Top / Header */}
              <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-700 font-bold shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                        {dept.code}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{dept.name}</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 max-w-2xl">{dept.description}</p>
                    <div className="flex items-center gap-4 mt-2 text-[11px] text-slate-500">
                      <span>Head: <strong className="text-slate-700 font-semibold">{dept.head_name || 'Unassigned'}</strong></span>
                      <span>Budget: <strong className="text-slate-800">{formatCurrency(dept.budget_allocated)}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Metrics & Actions */}
                <div className="flex items-center gap-4 shrink-0">
                  <div className="flex items-center gap-3 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                    <div className="text-center">
                      <span className="block font-bold text-slate-900">{dept.sections_count}</span>
                      <span className="text-[10px] text-slate-400">Sections</span>
                    </div>
                    <div className="w-px h-6 bg-slate-200"></div>
                    <div className="text-center">
                      <span className="block font-bold text-slate-900">{dept.staff_count}</span>
                      <span className="text-[10px] text-slate-400">Staff</span>
                    </div>
                    <div className="w-px h-6 bg-slate-200"></div>
                    <div className="text-center">
                      <span className="block font-bold text-slate-900">{dept.projects_count}</span>
                      <span className="text-[10px] text-slate-400">Projects</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => viewDepartmentDetails(dept.id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors"
                    >
                      {isExpanded ? 'Hide Sub-Units' : 'View Sections'}
                    </button>

                    {isSuperAdmin && (
                      <>
                        <button
                          onClick={() => handleOpenEditDept(dept)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit Department"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteDept(dept)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Department"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded Sub-Units Drawer */}
              {isExpanded && (
                <div className="border-t border-slate-100 bg-slate-50/70 p-5 rounded-b-xl">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FolderTree className="w-4 h-4 text-sky-600" />
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Operational Sections under {dept.name}
                      </h4>
                    </div>
                    {isSuperAdmin && (
                      <button
                        onClick={() => handleOpenCreateSec(dept.id)}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Section
                      </button>
                    )}
                  </div>

                  {expandedDeptDetails?.sections?.length === 0 ? (
                    <div className="p-4 rounded-lg bg-white border border-slate-200 text-center text-xs text-slate-500">
                      No specialized operational sections defined for this department yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {expandedDeptDetails?.sections?.map((sec) => (
                        <div
                          key={sec.id}
                          className="p-3.5 rounded-lg bg-white border border-slate-200 shadow-xs flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-1.5">
                              <span className="font-mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                                {sec.code}
                              </span>
                              {isSuperAdmin && (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => handleOpenEditSec(sec)}
                                    className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteSec(sec)}
                                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                            <h5 className="text-xs font-bold text-slate-900">{sec.name}</h5>
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{sec.description}</p>
                          </div>
                          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                            <span>Head: <strong>{sec.head_name || 'None'}</strong></span>
                            <span>{sec.staff_count} Staff</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* --- Department Modal --- */}
      <Modal
        isOpen={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        title={editingDept ? `Edit Department: ${editingDept.code}` : 'Create New Department'}
      >
        <form onSubmit={handleSaveDept} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Department Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. TQAS"
                value={deptForm.code}
                onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Allocated Capital Budget (LKR)</label>
              <input
                type="number"
                step="1000"
                placeholder="e.g. 15000000"
                value={deptForm.budget_allocated}
                onChange={(e) => setDeptForm({ ...deptForm, budget_allocated: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Department Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Testing & Quality Assurance Services"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Head of Department (Designee)</label>
            <select
              value={deptForm.head_of_department_id}
              onChange={(e) => setDeptForm({ ...deptForm, head_of_department_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
            >
              <option value="">-- Select Officer --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.designation})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description & Mandate</label>
            <textarea
              rows={3}
              placeholder="State the institutional responsibilities and scope of this department..."
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeptModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold transition-colors shadow-xs"
            >
              {editingDept ? 'Update Department' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>

      {/* --- Section Modal --- */}
      <Modal
        isOpen={secModalOpen}
        onClose={() => setSecModalOpen(false)}
        title={editingSec ? `Edit Section: ${editingSec.code}` : 'Add Section to Department'}
      >
        <form onSubmit={handleSaveSec} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Section Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. LAB-PHYS"
                value={secForm.code}
                onChange={(e) => setSecForm({ ...secForm, code: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Head of Section</label>
              <select
                value={secForm.head_of_section_id}
                onChange={(e) => setSecForm({ ...secForm, head_of_section_id: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
              >
                <option value="">-- Select Section Head --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.designation})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Section Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Physical Testing Laboratory"
              value={secForm.name}
              onChange={(e) => setSecForm({ ...secForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description & Core Activities</label>
            <textarea
              rows={3}
              placeholder="Operational activities performed in this section..."
              value={secForm.description}
              onChange={(e) => setSecForm({ ...secForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-sky-500 text-xs"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSecModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold transition-colors shadow-xs"
            >
              {editingSec ? 'Update Section' : 'Save Section'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
