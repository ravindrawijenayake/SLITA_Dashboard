import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Modal } from '../../components/Modal';
import {
  Award,
  Plus,
  Search,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Layers,
  ShieldCheck,
  Check,
  X,
  Briefcase
} from 'lucide-react';

export function SalaryCodesTab({ showFeedback, isSuperAdmin }) {
  const [salaryCodes, setSalaryCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [submitting, setSubmitting] = useState(false);

  function emptyForm() {
    return {
      code: '',
      title: '',
      category: 'SENIOR_MANAGEMENT',
      salary_scale: '',
      minimum_basic: '',
      maximum_basic: '',
      description: '',
      is_active: true
    };
  }

  useEffect(() => {
    loadSalaryCodes();
  }, []);

  async function loadSalaryCodes() {
    setLoading(true);
    try {
      const res = await api.get('/salary-codes');
      setSalaryCodes(res.data || []);
    } catch (err) {
      showFeedback('error', 'Failed to retrieve salary codes: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditingCode(null);
    setForm(emptyForm());
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingCode(item);
    setForm({
      code: item.code || '',
      title: item.title || '',
      category: item.category || 'SENIOR_MANAGEMENT',
      salary_scale: item.salary_scale || '',
      minimum_basic: item.minimum_basic || '',
      maximum_basic: item.maximum_basic || '',
      description: item.description || '',
      is_active: item.is_active !== undefined ? item.is_active : true
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.code.trim() || !form.title.trim() || !form.salary_scale.trim()) {
      showFeedback('error', 'Salary Code, Official Title, and Salary Scale are mandatory.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        title: form.title.trim(),
        category: form.category,
        salary_scale: form.salary_scale.trim(),
        minimum_basic: parseFloat(form.minimum_basic) || 0,
        maximum_basic: parseFloat(form.maximum_basic) || 0,
        description: form.description ? form.description.trim() : '',
        is_active: form.is_active
      };

      if (editingCode) {
        await api.put(`/salary-codes/${editingCode.id}`, payload);
        showFeedback('success', `Salary code "${payload.code}" updated successfully.`);
      } else {
        await api.post('/salary-codes', payload);
        showFeedback('success', `New salary code "${payload.code}" added to SLITA cadre scale.`);
      }

      setModalOpen(false);
      loadSalaryCodes();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item) {
    const confirmMsg = `Are you sure you want to remove salary code "${item.code}" (${item.title})?\n\nIf staff members are assigned to this code, it will be safely deactivated.`;
    if (!window.confirm(confirmMsg)) return;

    try {
      const res = await api.delete(`/salary-codes/${item.id}`);
      showFeedback('success', res.data?.message || `Salary code "${item.code}" removed.`);
      loadSalaryCodes();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  const categoryBadges = {
    EXECUTIVE: { label: 'Executive Management', bg: 'bg-purple-100 text-purple-800 border-purple-300' },
    SENIOR_MANAGEMENT: { label: 'Senior Management', bg: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
    ACADEMIC_TECHNICAL: { label: 'Academic & Technical', bg: 'bg-sky-100 text-sky-800 border-sky-300' },
    SUPPORT: { label: 'Operational Support', bg: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    PRIMARY: { label: 'Primary Level', bg: 'bg-slate-100 text-slate-800 border-slate-300' }
  };

  const filteredCodes = salaryCodes.filter((item) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      item.code?.toLowerCase().includes(q) ||
      item.title?.toLowerCase().includes(q) ||
      item.salary_scale?.toLowerCase().includes(q) ||
      item.category?.toLowerCase().includes(q);
    const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Total Cadre Codes</div>
            <div className="text-xl font-bold text-slate-900">{salaryCodes.length} Registered</div>
          </div>
        </div>

        <div className="bg-purple-50/50 border border-purple-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-purple-700 uppercase tracking-wide">Executive (HM)</div>
            <div className="text-xl font-bold text-purple-900">
              {salaryCodes.filter((c) => c.category === 'EXECUTIVE').length} Scales
            </div>
          </div>
        </div>

        <div className="bg-sky-50/50 border border-sky-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-sky-700 uppercase tracking-wide">Academic / Tech (JM/MM)</div>
            <div className="text-xl font-bold text-sky-900">
              {salaryCodes.filter((c) => c.category === 'ACADEMIC_TECHNICAL' || c.category === 'SENIOR_MANAGEMENT').length} Scales
            </div>
          </div>
        </div>

        <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide">Support & Skilled (MA/PL)</div>
            <div className="text-xl font-bold text-emerald-900">
              {salaryCodes.filter((c) => c.category === 'SUPPORT' || c.category === 'PRIMARY').length} Scales
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-slate-50/80 p-3 rounded-xl border border-slate-200">
        <div className="flex-1 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by code (e.g. HM 1-3, MM 1-2), title, or salary scale..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
          >
            <option value="ALL">All Cadre Categories</option>
            <option value="EXECUTIVE">Executive Management (HM)</option>
            <option value="SENIOR_MANAGEMENT">Senior Management (MM)</option>
            <option value="ACADEMIC_TECHNICAL">Academic & Technical (JM)</option>
            <option value="SUPPORT">Operational Support (MA)</option>
            <option value="PRIMARY">Primary Level (PL)</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadSalaryCodes}
            className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 transition-colors"
            title="Refresh Codes"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {isSuperAdmin && (
            <button
              onClick={openCreate}
              className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs shadow-sm transition-all flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" /> Add Salary Code
            </button>
          )}
        </div>
      </div>

      {/* Salary Codes Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Cadre Code</th>
                <th className="py-3 px-4">Official Title & Hierarchy</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4">Government Salary Scale (MSD)</th>
                <th className="py-3 px-4">Basic Range (LKR)</th>
                <th className="py-3 px-4 text-center">Status</th>
                {isSuperAdmin && <th className="py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 7 : 6} className="py-10 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-sky-500" />
                    Loading SLITA institutional salary codes...
                  </td>
                </tr>
              ) : filteredCodes.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 7 : 6} className="py-10 text-center text-slate-400">
                    No matching salary codes found.
                  </td>
                </tr>
              ) : (
                filteredCodes.map((item) => {
                  const badge = categoryBadges[item.category] || {
                    label: item.category,
                    bg: 'bg-slate-100 text-slate-700 border-slate-300'
                  };
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-sky-700">
                        <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200">
                          {item.code}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.title}</div>
                        {item.description && (
                          <div className="text-[11px] text-slate-500 truncate max-w-xs">{item.description}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${badge.bg}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700 font-medium">
                        {item.salary_scale}
                      </td>
                      <td className="py-3 px-4 text-slate-800">
                        <div className="font-semibold">
                          LKR {parseFloat(item.minimum_basic || 0).toLocaleString()} – {parseFloat(item.maximum_basic || 0).toLocaleString()}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            item.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {item.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      {isSuperAdmin && (
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEdit(item)}
                              className="p-1 rounded hover:bg-sky-50 text-slate-500 hover:text-sky-600 transition-colors"
                              title="Edit Salary Code"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(item)}
                              className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                              title="Remove Salary Code"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCode ? `Edit Salary Code: ${editingCode.code}` : 'Register New SLITA Salary Code'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                Salary Code <span className="text-rose-500">*</span>
              </label>
              <input
                required
                placeholder="e.g. HM 1-3, MM 1-2, JM 1-2"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                Classification Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              >
                <option value="EXECUTIVE">Executive Management (HM)</option>
                <option value="SENIOR_MANAGEMENT">Senior Management (MM)</option>
                <option value="ACADEMIC_TECHNICAL">Academic & Technical (JM)</option>
                <option value="SUPPORT">Operational Support (MA)</option>
                <option value="PRIMARY">Primary Level (PL)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Official Title / Cadre Designation <span className="text-rose-500">*</span>
            </label>
            <input
              required
              placeholder="e.g. Senior Technologist / Lecturer (Clothing Technology)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Government Salary Scale (MSD Circular) <span className="text-rose-500">*</span>
            </label>
            <input
              required
              placeholder="e.g. Rs. 53,175 - 1,375 x 10 - 66,925"
              value={form.salary_scale}
              onChange={(e) => setForm({ ...form, salary_scale: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50 font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                Minimum Basic Salary (LKR)
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="53175"
                value={form.minimum_basic}
                onChange={(e) => setForm({ ...form, minimum_basic: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
                Maximum Basic Salary (LKR)
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="66925"
                value={form.maximum_basic}
                onChange={(e) => setForm({ ...form, maximum_basic: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1 uppercase tracking-wide">
              Cadre Role Description & Scheme of Recruitment Notes
            </label>
            <textarea
              rows="3"
              placeholder="Duties, qualifications, eligible departments, and promotion hierarchy guidelines..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="is_active"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <label htmlFor="is_active" className="text-xs text-slate-700 font-medium">
              Active in institutional recruitment & salary scheme
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium text-xs transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs shadow-sm transition-all flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              {submitting ? 'Saving...' : editingCode ? 'Update Salary Code' : 'Save Salary Code'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default SalaryCodesTab;
