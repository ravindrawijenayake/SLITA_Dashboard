import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import {
  CheckSquare,
  Clock,
  UserPlus,
  Send,
  Calendar,
  AlertCircle,
  TrendingUp,
  Layers,
  FileText,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Sliders,
  ChevronRight
} from 'lucide-react';

export function TaskPerformance() {
  const { currentUser, isSuperAdmin, isChairman, isExecutiveDirector, isDeptHead } = useAuth();

  const [activeTab, setActiveTab] = useState('my_tasks'); // 'my_tasks', 'subordinate_mgmt', 'logs'
  const [tasks, setTasks] = useState([]);
  const [subordinates, setSubordinates] = useState([]);
  const [performanceLogs, setPerformanceLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modal: Update Progress / Mark Performance
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [progressForm, setProgressForm] = useState({
    status: 'IN_PROGRESS',
    completion_percentage: 50,
    hours_spent: 4.0,
    achievements: '',
    blockers_challenges: '',
    status_marker: 'ON_TRACK'
  });

  // Modal: Assign Task to Subordinate
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    assigned_to_id: '',
    priority: 'MEDIUM',
    due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });

  const canAssignSubordinates = isSuperAdmin || isChairman || isExecutiveDirector || isDeptHead || (currentUser?.rank_level >= 6);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  async function loadData() {
    setLoading(true);
    try {
      if (activeTab === 'my_tasks') {
        const res = await api.get('/tasks?scope=my_tasks');
        setTasks(res.data);
      } else if (activeTab === 'subordinate_mgmt') {
        const [tasksRes, subRes] = await Promise.all([
          api.get('/tasks?scope=assigned_by_me'),
          api.get('/tasks/assignable-subordinates')
        ]);
        setTasks(tasksRes.data);
        setSubordinates(subRes.data);
        if (subRes.data.length > 0 && !assignForm.assigned_to_id) {
          setAssignForm(prev => ({ ...prev, assigned_to_id: subRes.data[0].id }));
        }
      } else if (activeTab === 'logs') {
        const res = await api.get('/tasks/performance-records');
        setPerformanceLogs(res.data);
      }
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

  function handleOpenUpdateModal(task) {
    setSelectedTask(task);
    setProgressForm({
      status: task.status,
      completion_percentage: task.completion_percentage || 0,
      hours_spent: 3.5,
      achievements: '',
      blockers_challenges: '',
      status_marker: 'ON_TRACK'
    });
    setUpdateModalOpen(true);
  }

  async function handleSaveProgress(e) {
    e.preventDefault();
    if (!selectedTask) return;

    try {
      // 1. Submit progress record to immutable performance log
      await api.post('/tasks/performance-records', {
        task_id: selectedTask.id,
        hours_spent: progressForm.hours_spent,
        progress_percentage: progressForm.completion_percentage,
        achievements: progressForm.achievements,
        blockers_challenges: progressForm.blockers_challenges,
        status_marker: progressForm.status_marker
      });

      // 2. Update task completion status
      await api.put(`/tasks/${selectedTask.id}/progress`, {
        status: progressForm.status,
        completion_percentage: progressForm.completion_percentage,
        feedback: progressForm.achievements
      });

      showFeedback('success', 'Performance record and milestone progress successfully updated.');
      setUpdateModalOpen(false);
      loadData();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleAssignTask(e) {
    e.preventDefault();
    try {
      await api.post('/tasks', assignForm);
      showFeedback('success', 'Task successfully assigned to subordinate officer.');
      setAssignModalOpen(false);
      setAssignForm({
        title: '',
        description: '',
        assigned_to_id: subordinates[0]?.id || '',
        priority: 'MEDIUM',
        due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      });
      loadData();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-400/30">
                Institutional Cadre Operations
              </span>
              <span className="text-xs text-slate-400">• SLITA Progress Tracker</span>
            </div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              Task Management & Performance Center
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Facilitate daily/weekly performance milestone logs for all officers, and manage top-down task allocation across SLITA organizational hierarchies.
            </p>
          </div>

          {canAssignSubordinates && (
            <button
              onClick={() => setAssignModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-600/30 transition-all cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Assign Task to Subordinate</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-3 transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          )}
          <span className="font-medium">{feedback.message}</span>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('my_tasks')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'my_tasks'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>My Tasks & Progress Updates</span>
          </button>

          {canAssignSubordinates && (
            <button
              onClick={() => setActiveTab('subordinate_mgmt')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'subordinate_mgmt'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Subordinate Tasks & Monitoring</span>
              {subordinates.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-sky-100 text-sky-800 text-[10px]">
                  {subordinates.length}
                </span>
              )}
            </button>
          )}

          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'logs'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Milestone History Log</span>
          </button>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          title="Refresh Data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="text-center">
            <RefreshCw className="w-7 h-7 text-sky-600 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Loading task records...</p>
          </div>
        </div>
      ) : activeTab === 'my_tasks' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Tasks Assigned Directly to You ({tasks.length})
            </h2>
            <span className="text-xs text-slate-500">
              Update progress milestones to reflect in institutional performance summaries.
            </span>
          </div>

          {tasks.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
              <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-800">No Pending Tasks Assigned</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                You have no outstanding assignments at this moment. You can log self-directed work hours in the Milestone History tab.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white rounded-xl p-5 border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-bold">
                        {task.code}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <PriorityBadge priority={task.priority} />
                        <StatusBadge status={task.status} />
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 mb-1">{task.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2 mb-3">{task.description}</p>

                    <div className="text-[11px] text-slate-500 space-y-1 mb-4 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      <div className="flex justify-between">
                        <span>Assigned By:</span>
                        <strong className="text-slate-800">{task.assigner_name}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Target Due Date:</span>
                        <span className="font-semibold text-slate-700">{task.due_date || 'Ongoing'}</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1 mb-4">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-600 font-medium">Completion:</span>
                        <span className="font-bold text-sky-700">{task.completion_percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            task.completion_percentage >= 100
                              ? 'bg-emerald-500'
                              : task.completion_percentage >= 50
                              ? 'bg-sky-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${task.completion_percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleOpenUpdateModal(task)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Update Progress / Log Work</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'subordinate_mgmt' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Subordinate Tasks & Workload Oversight ({tasks.length})
              </h2>
              <p className="text-xs text-slate-500">
                Direct and indirect assignments within your institutional reporting purview.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Task Code & Title</th>
                    <th className="py-3 px-4">Assigned Subordinate</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Progress (%)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No subordinate tasks assigned yet. Click "Assign Task to Subordinate" to create one.
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task) => (
                      <tr key={task.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{task.title}</div>
                          <span className="text-[10px] font-mono text-slate-400">{task.code}</span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-800">{task.assignee_name}</div>
                          <div className="text-[10px] text-slate-500">{task.assignee_designation}</div>
                        </td>
                        <td className="py-3 px-4">
                          <PriorityBadge priority={task.priority} />
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700">{task.completion_percentage}%</span>
                            <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="h-full bg-sky-500"
                                style={{ width: `${task.completion_percentage}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={task.status} />
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-medium">
                          {task.due_date || 'Not specified'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Official Performance & Milestone Records
            </h2>
            <span className="text-xs text-slate-500">
              Audit-verified log entries submitted by officers.
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
            {performanceLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                No milestone records logged yet.
              </div>
            ) : (
              performanceLogs.map((log) => (
                <div key={log.id} className="p-4 hover:bg-slate-50/60 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <strong className="text-xs font-bold text-slate-900">{log.officer_name}</strong>
                      <span className="text-[11px] text-slate-500">({log.officer_designation})</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-bold text-slate-700">
                        {log.hours_spent} Hours Logged
                      </span>
                      <span>{log.log_date}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 mb-1">
                    <strong className="text-slate-900">Work Achievements: </strong>
                    {log.achievements}
                  </p>

                  {log.blockers_challenges && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 p-1.5 rounded border border-amber-200/60 mt-1">
                      <strong>Challenges: </strong> {log.blockers_challenges}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal: Update Progress / Mark Performance */}
      <Modal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        title="Mark Performance & Update Task Progress"
      >
        {selectedTask && (
          <form onSubmit={handleSaveProgress} className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="text-[10px] font-mono text-slate-400 uppercase font-bold">Selected Task</span>
              <h4 className="font-bold text-slate-900">{selectedTask.title}</h4>
              <p className="text-[11px] text-slate-500 mt-0.5">{selectedTask.code}</p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span>Task Completion Percentage:</span>
                <span className="font-bold text-sky-600">{progressForm.completion_percentage}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={progressForm.completion_percentage}
                onChange={(e) =>
                  setProgressForm({
                    ...progressForm,
                    completion_percentage: parseInt(e.target.value, 10),
                    status: parseInt(e.target.value, 10) === 100 ? 'COMPLETED' : 'IN_PROGRESS'
                  })
                }
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status State
                </label>
                <select
                  value={progressForm.status}
                  onChange={(e) => setProgressForm({ ...progressForm, status: e.target.value })}
                  className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white"
                >
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="REVIEW">Under Review</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="PENDING">Pending</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hours Spent Today
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="16"
                  required
                  value={progressForm.hours_spent}
                  onChange={(e) => setProgressForm({ ...progressForm, hours_spent: parseFloat(e.target.value) })}
                  className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Accomplishments & Milestone Summary *
              </label>
              <textarea
                required
                rows={3}
                value={progressForm.achievements}
                onChange={(e) => setProgressForm({ ...progressForm, achievements: e.target.value })}
                placeholder="Describe specific lab tests performed, pattern designs finalized, administrative forms processed, or lessons conducted..."
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operational Blockers / Challenges (Optional)
              </label>
              <input
                type="text"
                value={progressForm.blockers_challenges}
                onChange={(e) => setProgressForm({ ...progressForm, blockers_challenges: e.target.value })}
                placeholder="e.g. Awaiting test chemical reagents or raw sample delivery"
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setUpdateModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                Save Performance Entry
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Assign Task to Subordinate */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Assign Official Task to Subordinate"
      >
        <form onSubmit={handleAssignTask} className="space-y-4">
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-800">
            <span className="font-bold block mb-0.5">Hierarchy Guardrail Active</span>
            The assignee selector is strictly filtered to verified subordinates in your reporting structure.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Subordinate Officer *
            </label>
            <select
              required
              value={assignForm.assigned_to_id}
              onChange={(e) => setAssignForm({ ...assignForm, assigned_to_id: e.target.value })}
              className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white"
            >
              {subordinates.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.full_name} — {sub.designation} ({sub.department_name || sub.wing_name} • Rank {sub.rank_level})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={assignForm.title}
              onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
              placeholder="e.g. Chemical testing and azo dye spectrometer analysis"
              className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description & Specific Instructions
            </label>
            <textarea
              rows={3}
              value={assignForm.description}
              onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })}
              placeholder="Detail deliverables, sample requirements, test standards (ISO / SLS), and milestone criteria..."
              className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority Level
              </label>
              <select
                value={assignForm.priority}
                onChange={(e) => setAssignForm({ ...assignForm, priority: e.target.value })}
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Due Date
              </label>
              <input
                type="date"
                required
                value={assignForm.due_date}
                onChange={(e) => setAssignForm({ ...assignForm, due_date: e.target.value })}
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md cursor-pointer"
            >
              Dispatch Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
