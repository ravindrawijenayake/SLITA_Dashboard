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
  ChevronRight,
  Plus,
  X,
  Check,
  XCircle,
  Tag,
  Filter,
  CalendarRange,
  Clock3,
  AlertTriangle
} from 'lucide-react';

export function TaskPerformance() {
  const { currentUser, isSuperAdmin, isChairman, isExecutiveDirector, isDeptHead } = useAuth();

  const [activeTab, setActiveTab] = useState('allocations'); // 'allocations', 'my_tasks', 'subordinate_mgmt', 'logs'
  const [tasks, setTasks] = useState([]);
  const [subordinates, setSubordinates] = useState([]);
  const [performanceLogs, setPerformanceLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Allocations State & KPIs
  const [allocations, setAllocations] = useState([]);
  const [allocationKpis, setAllocationKpis] = useState(null);
  const [allocScope, setAllocScope] = useState('all'); // 'all', 'my_allocations', 'assigned_by_me'
  const [allocStatus, setAllocStatus] = useState('');
  const [allocType, setAllocType] = useState('');
  const [createAllocModalOpen, setCreateAllocModalOpen] = useState(false);
  const [refuseModalOpen, setRefuseModalOpen] = useState(false);
  const [selectedAlloc, setSelectedAlloc] = useState(null);

  const [createAllocForm, setCreateAllocForm] = useState({
    title: '',
    description: '',
    assignee_id: '',
    type: 'Class',
    bsc_category: 'Internal Process',
    estimated_hours: '',
    timeslots: [{ start_ts: '', end_ts: '' }]
  });

  const [refuseForm, setRefuseForm] = useState({
    reason: '',
    alternatives: [{ start_ts: '', end_ts: '' }]
  });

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
  }, [activeTab, allocScope, allocStatus, allocType]);

  async function loadAllocations() {
    try {
      const params = new URLSearchParams();
      if (allocScope) params.append('scope', allocScope);
      if (allocStatus) params.append('status', allocStatus);
      if (allocType) params.append('type', allocType);

      const [allocRes, kpiRes, subRes] = await Promise.all([
        api.get(`/tasks/allocations?${params.toString()}`),
        api.get('/tasks/allocations/kpis'),
        api.get('/tasks/assignable-subordinates')
      ]);
      setAllocations(allocRes.data || []);
      setAllocationKpis(kpiRes.data || null);
      setSubordinates(subRes.data || []);
      if (subRes.data?.length > 0 && !createAllocForm.assignee_id) {
        setCreateAllocForm(prev => ({ ...prev, assignee_id: subRes.data[0].id }));
      }
    } catch (err) {
      console.error(err);
      showFeedback('error', 'Failed to load task allocations: ' + err.message);
    }
  }

  async function loadData() {
    setLoading(true);
    try {
      if (activeTab === 'allocations') {
        await loadAllocations();
      } else if (activeTab === 'my_tasks') {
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

  async function handleAcceptAllocation(alloc) {
    try {
      await api.patch(`/tasks/allocations/${alloc.id}/respond`, { action: 'accept' });
      showFeedback('success', `Allocation "${alloc.title}" accepted.`);
      await loadAllocations();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  function handleOpenRefuseModal(alloc) {
    setSelectedAlloc(alloc);
    setRefuseForm({
      reason: '',
      alternatives: [{ start_ts: '', end_ts: '' }]
    });
    setRefuseModalOpen(true);
  }

  async function handleSubmitRefusal(e) {
    e.preventDefault();
    if (!refuseForm.reason.trim()) {
      showFeedback('error', 'A refusal reason is mandatory.');
      return;
    }
    try {
      const cleanAlts = refuseForm.alternatives.filter(a => a.start_ts && a.end_ts);
      await api.patch(`/tasks/allocations/${selectedAlloc.id}/respond`, {
        action: 'refuse',
        reason: refuseForm.reason,
        alternatives: cleanAlts
      });
      showFeedback('success', 'Allocation refused with reason recorded and alternative slots proposed.');
      setRefuseModalOpen(false);
      await loadAllocations();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleCompleteAllocation(alloc) {
    try {
      await api.patch(`/tasks/allocations/${alloc.id}/respond`, { action: 'complete' });
      showFeedback('success', `Allocation "${alloc.title}" marked as Completed.`);
      await loadAllocations();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
    }
  }

  async function handleCreateAllocationSubmit(e) {
    e.preventDefault();
    if (!createAllocForm.title.trim() || !createAllocForm.assignee_id) {
      showFeedback('error', 'Please fill in title and select an assignee.');
      return;
    }
    const cleanSlots = createAllocForm.timeslots.filter(s => s.start_ts && s.end_ts);
    try {
      await api.post('/tasks/allocations', {
        title: createAllocForm.title,
        description: createAllocForm.description,
        assignee_id: createAllocForm.assignee_id,
        type: createAllocForm.type,
        bsc_category: createAllocForm.bsc_category,
        estimated_hours: createAllocForm.estimated_hours ? parseFloat(createAllocForm.estimated_hours) : null,
        timeslots: cleanSlots
      });
      showFeedback('success', 'Task allocation dispatched and notification sent to assignee.');
      setCreateAllocModalOpen(false);
      setCreateAllocForm({
        title: '',
        description: '',
        assignee_id: subordinates[0]?.id || '',
        type: 'Class',
        bsc_category: 'Internal Process',
        estimated_hours: '',
        timeslots: [{ start_ts: '', end_ts: '' }]
      });
      await loadAllocations();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || err.message);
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
          className={`p-4 rounded-xl border text-xs flex items-center gap-3 transition-all ${feedback.type === 'success'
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
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setActiveTab('allocations')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'allocations'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
          >
            <CalendarRange className="w-4 h-4 text-sky-400" />
            <span>Task Allocations & Workflow (RBAC)</span>
            {allocations.filter(a => a.status === 'Pending').length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white font-bold text-[10px]">
                {allocations.filter(a => a.status === 'Pending').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('my_tasks')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'my_tasks'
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
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'subordinate_mgmt'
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
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${activeTab === 'logs'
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
                          className={`h-full rounded-full transition-all duration-500 ${task.completion_percentage >= 100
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
      ) : activeTab === 'logs' ? (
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
      ) : activeTab === 'allocations' ? (
        <div className="space-y-6">
          {/* Allocation KPI Summary Cards */}
          {allocationKpis && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Total Allocations</span>
                  <CalendarRange className="w-4 h-4 text-sky-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900">{allocationKpis.total}</div>
                <div className="flex items-center gap-1.5 mt-2 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                    {allocationKpis.pending} Pending
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-semibold">
                    {allocationKpis.accepted} Accepted
                  </span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Acceptance Rate</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900">{allocationKpis.acceptance_rate}%</div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-1.5 rounded-full"
                    style={{ width: `${Math.min(100, allocationKpis.acceptance_rate)}%` }}
                  ></div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Refusal / Conflict Rate</span>
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                </div>
                <div className="text-2xl font-bold text-rose-600">{allocationKpis.refusal_rate}%</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {allocationKpis.refused} refused • {allocationKpis.altered} altered
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Completed Tasks</span>
                  <Check className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900">{allocationKpis.completed}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {allocationKpis.completion_rate}% institutional fulfillment
                </div>
              </div>
            </div>
          )}

          {/* Allocation Breakdown by Type */}
          {allocationKpis?.by_type && (
            <div className="flex items-center gap-2 flex-wrap text-xs bg-slate-100/70 p-2.5 rounded-xl border border-slate-200">
              <span className="font-semibold text-slate-600 mr-2 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" /> Allocations by Domain:
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 font-medium">
                Teaching & Class: <strong>{allocationKpis.by_type.Class}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-700 font-medium">
                Project & Consultancies: <strong>{allocationKpis.by_type.Project}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 font-medium">
                Procurement & Testing: <strong>{allocationKpis.by_type.Procurement}</strong>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-purple-50 border border-purple-200 text-purple-700 font-medium">
                Special Assignments: <strong>{allocationKpis.by_type.SpecialAssignment}</strong>
              </span>
            </div>
          )}

          {/* Toolbar: Filters & Create Action */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Scope:
              </span>
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  onClick={() => setAllocScope('all')}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${allocScope === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  All Visible
                </button>
                <button
                  onClick={() => setAllocScope('my_allocations')}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${allocScope === 'my_allocations' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Assigned to Me
                </button>
                <button
                  onClick={() => setAllocScope('assigned_by_me')}
                  className={`px-3 py-1 rounded-md transition-all cursor-pointer ${allocScope === 'assigned_by_me' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Assigned by Me
                </button>
              </div>

              {/* Status Filter */}
              <select
                value={allocStatus}
                onChange={(e) => setAllocStatus(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 font-medium outline-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Accepted">Accepted</option>
                <option value="Refused">Refused</option>
                <option value="Altered">Altered</option>
                <option value="Completed">Completed</option>
              </select>

              {/* Type Filter */}
              <select
                value={allocType}
                onChange={(e) => setAllocType(e.target.value)}
                className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 font-medium outline-none cursor-pointer"
              >
                <option value="">All Types</option>
                <option value="Class">Class</option>
                <option value="Project">Project</option>
                <option value="Procurement">Procurement</option>
                <option value="SpecialAssignment">Special Assignment</option>
              </select>
            </div>

            {canAssignSubordinates && (
              <button
                onClick={() => setCreateAllocModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-xs transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Allocate Task / Timeslot</span>
              </button>
            )}
          </div>

          {/* Allocations Cards List */}
          <div className="space-y-4">
            {allocations.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
                <CalendarRange className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-slate-800">No task allocations found</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  {allocScope === 'my_allocations'
                    ? "You currently have no tasks allocated to your officer profile."
                    : "No allocations match the selected criteria under your supervisory scope."}
                </p>
              </div>
            ) : (
              allocations.map((alloc) => {
                const isAssignee = alloc.assignee_id === currentUser?.id;
                const isAllocator = alloc.allocator_id === currentUser?.id;
                const isSupervisorOrTop = isSuperAdmin || isChairman || currentUser?.rank_level >= 8 || isAllocator;

                const typeColors = {
                  Class: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                  Project: 'bg-sky-50 text-sky-700 border-sky-200',
                  Procurement: 'bg-amber-50 text-amber-700 border-amber-200',
                  SpecialAssignment: 'bg-purple-50 text-purple-700 border-purple-200'
                };

                const statusColors = {
                  Pending: 'bg-amber-100 text-amber-800 border-amber-300',
                  Accepted: 'bg-blue-100 text-blue-800 border-blue-300',
                  Refused: 'bg-rose-100 text-rose-800 border-rose-300',
                  Altered: 'bg-purple-100 text-purple-800 border-purple-300',
                  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-300'
                };

                return (
                  <div
                    key={alloc.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition-all space-y-4"
                  >
                    {/* Top Row: Type, Status, and Creation Date */}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${typeColors[alloc.type] || 'bg-slate-100 text-slate-700'}`}>
                          {alloc.type}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusColors[alloc.status] || 'bg-slate-100 text-slate-700'}`}>
                          {alloc.status}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(alloc.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>

                    {/* Title & Description */}
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{alloc.title}</h3>
                      {alloc.description && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{alloc.description}</p>
                      )}
                    </div>

                    {/* Parties: Allocator & Assignee */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50/80 rounded-lg text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Allocated By Superior</span>
                        <div className="font-semibold text-slate-900">{alloc.allocator_name}</div>
                        <div className="text-[11px] text-slate-500">{alloc.allocator_designation}</div>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Assigned Officer</span>
                        <div className="font-semibold text-slate-900">{alloc.assignee_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {alloc.assignee_designation} • Rank {alloc.assignee_rank} {alloc.department_name && `(${alloc.department_name})`}
                        </div>
                      </div>
                    </div>

                    {/* Scheduled Timeslots */}
                    {alloc.timeslots && alloc.timeslots.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                          <Clock3 className="w-3.5 h-3.5 text-slate-400" /> Scheduled Timeslots ({alloc.timeslots.length}):
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {alloc.timeslots.map((slot, idx) => (
                            <div
                              key={slot.id || idx}
                              className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 text-xs font-mono flex items-center gap-1.5"
                            >
                              <Calendar className="w-3 h-3 text-sky-600" />
                              <span>
                                {new Date(slot.start_ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                {' — '}
                                {new Date(slot.end_ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Refusal Reason & Alternatives Banner (if Refused or Altered) */}
                    {(alloc.status === 'Refused' || alloc.status === 'Altered' || alloc.refusal_reason) && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs space-y-2">
                        <div className="flex items-start gap-2">
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-rose-900">Refusal / Alteration Notice:</span>
                            <p className="text-rose-800 mt-0.5">{alloc.refusal_reason || 'No detailed reason text recorded.'}</p>
                          </div>
                        </div>

                        {alloc.alternatives && alloc.alternatives.length > 0 && (
                          <div className="pt-2 border-t border-rose-200/70">
                            <span className="text-[11px] font-bold text-rose-950 block mb-1">
                              Proposed Alternative Timeslots ({alloc.alternatives.length}):
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {alloc.alternatives.map((alt, idx) => (
                                <div
                                  key={alt.id || idx}
                                  className="px-2.5 py-1 rounded bg-white border border-rose-300 text-rose-900 text-[11px] font-mono flex items-center gap-1.5 shadow-2xs"
                                >
                                  <Clock className="w-3 h-3 text-rose-500" />
                                  <span>
                                    {new Date(alt.start_ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                    {' — '}
                                    {new Date(alt.end_ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 flex-wrap">
                      {/* Assignee Actions for Pending Allocation */}
                      {isAssignee && alloc.status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleAcceptAllocation(alloc)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept Allocation</span>
                          </button>

                          <button
                            onClick={() => handleOpenRefuseModal(alloc)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Refuse / Propose Alternatives</span>
                          </button>
                        </>
                      )}

                      {/* Supervisor / Allocator Complete Action */}
                      {isSupervisorOrTop && alloc.status !== 'Completed' && (
                        <button
                          onClick={() => handleCompleteAllocation(alloc)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Mark Completed</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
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

      {/* Modal: Create Role-Based Task Allocation */}
      <Modal
        isOpen={createAllocModalOpen}
        onClose={() => setCreateAllocModalOpen(false)}
        title="Create Role-Based Task Allocation & Timeslots"
      >
        <form onSubmit={handleCreateAllocationSubmit} className="space-y-4">
          <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-xs text-sky-800">
            <span className="font-bold block mb-0.5">Hierarchical Role Delegation</span>
            Assign official teaching, project, procurement, or special institutional assignments with scheduled calendar timeslots.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Subordinate Assignee *
            </label>
            <select
              required
              value={createAllocForm.assignee_id}
              onChange={(e) => setCreateAllocForm({ ...createAllocForm, assignee_id: e.target.value })}
              className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white"
            >
              {subordinates.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.full_name} — {sub.designation} ({sub.department_name || sub.wing_name} • Rank {sub.rank_level})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Allocation Type *
              </label>
              <select
                value={createAllocForm.type}
                onChange={(e) => setCreateAllocForm({ ...createAllocForm, type: e.target.value })}
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                <option value="Class">Teaching / Class</option>
                <option value="Project">Project / Industrial Consultancy</option>
                <option value="Procurement">Procurement / Lab Standard</option>
                <option value="SpecialAssignment">Special Apex Assignment</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Allocation Title *
              </label>
              <input
                type="text"
                required
                value={createAllocForm.title}
                onChange={(e) => setCreateAllocForm({ ...createAllocForm, title: e.target.value })}
                placeholder="e.g. Conduct ISO Fabric Tensile Strength Practical"
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Detailed Scope & Deliverables
            </label>
            <textarea
              rows={2}
              value={createAllocForm.description}
              onChange={(e) => setCreateAllocForm({ ...createAllocForm, description: e.target.value })}
              placeholder="Outline specific objectives, batch details, standards, and expected documentation..."
              className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
            />
          </div>

          {/* Strategic Alignment (BSC) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Strategic Pillar (BSC) *
              </label>
              <select
                required
                value={createAllocForm.bsc_category}
                onChange={(e) => setCreateAllocForm({ ...createAllocForm, bsc_category: e.target.value })}
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 bg-white"
              >
                <option value="Financial">Financial (Revenue Generation, Cost Saving)</option>
                <option value="Customer & Student">Customer &amp; Student (Industry Training, Satisfaction)</option>
                <option value="Internal Process">Internal Process (Admin, Procurement, Operations)</option>
                <option value="Learning & Growth">Learning &amp; Growth (Staff R&amp;D, Capacity Building)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimated Effort (Hours)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={createAllocForm.estimated_hours}
                onChange={(e) => setCreateAllocForm({ ...createAllocForm, estimated_hours: e.target.value })}
                placeholder="e.g., 10.5"
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
              />
            </div>
          </div>

          {/* Dynamic Timeslots Section */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700">
                Scheduled Timeslots
              </label>
              <button
                type="button"
                onClick={() =>
                  setCreateAllocForm({
                    ...createAllocForm,
                    timeslots: [...createAllocForm.timeslots, { start_ts: '', end_ts: '' }]
                  })
                }
                className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Timeslot
              </button>
            </div>

            {createAllocForm.timeslots.map((slot, idx) => (
              <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                <div className="flex-1">
                  <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    value={slot.start_ts}
                    onChange={(e) => {
                      const newSlots = [...createAllocForm.timeslots];
                      newSlots[idx].start_ts = e.target.value;
                      setCreateAllocForm({ ...createAllocForm, timeslots: newSlots });
                    }}
                    className="block w-full px-2 py-1 text-xs rounded border border-slate-300 text-slate-900 outline-none bg-white"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">End Date & Time</label>
                  <input
                    type="datetime-local"
                    value={slot.end_ts}
                    onChange={(e) => {
                      const newSlots = [...createAllocForm.timeslots];
                      newSlots[idx].end_ts = e.target.value;
                      setCreateAllocForm({ ...createAllocForm, timeslots: newSlots });
                    }}
                    className="block w-full px-2 py-1 text-xs rounded border border-slate-300 text-slate-900 outline-none bg-white"
                  />
                </div>
                {createAllocForm.timeslots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const newSlots = createAllocForm.timeslots.filter((_, i) => i !== idx);
                      setCreateAllocForm({ ...createAllocForm, timeslots: newSlots });
                    }}
                    className="p-1 rounded text-rose-500 hover:bg-rose-50 cursor-pointer self-end mb-1"
                    title="Remove slot"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCreateAllocModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-md cursor-pointer"
            >
              Dispatch Task Allocation
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Refusal Reason & Alternative Proposals */}
      <Modal
        isOpen={refuseModalOpen}
        onClose={() => setRefuseModalOpen(false)}
        title="Refuse Allocation & Propose Alternative Slots"
      >
        {selectedAlloc && (
          <form onSubmit={handleSubmitRefusal} className="space-y-4">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900">
              <span className="font-bold block mb-0.5">Formal Refusal Protocol</span>
              SLITA regulations require a mandatory reason for refusing an assigned institutional task. You may also propose up to 3 alternative timeslots.
            </div>

            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Target Allocation</span>
              <h4 className="font-bold text-slate-900">{selectedAlloc.title}</h4>
              <p className="text-[11px] text-slate-500">Allocated by: {selectedAlloc.allocator_name} ({selectedAlloc.allocator_designation})</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Refusal Reason (Mandatory) *
              </label>
              <textarea
                required
                rows={3}
                value={refuseForm.reason}
                onChange={(e) => setRefuseForm({ ...refuseForm, reason: e.target.value })}
                placeholder="State specific conflict reason, e.g., Timetable schedule collision with NVQ IV lecture, prior court/audit summons, laboratory equipment maintenance..."
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 text-slate-900 outline-none"
              />
            </div>

            {/* Alternative Timeslots (Max 3) */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  Propose Alternative Timeslots (Max 3)
                </label>
                {refuseForm.alternatives.length < 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setRefuseForm({
                        ...refuseForm,
                        alternatives: [...refuseForm.alternatives, { start_ts: '', end_ts: '' }]
                      })
                    }
                    className="text-xs text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Alternative Slot
                  </button>
                )}
              </div>

              {refuseForm.alternatives.map((alt, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <div className="flex-1">
                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Proposed Start</label>
                    <input
                      type="datetime-local"
                      value={alt.start_ts}
                      onChange={(e) => {
                        const newAlts = [...refuseForm.alternatives];
                        newAlts[idx].start_ts = e.target.value;
                        setRefuseForm({ ...refuseForm, alternatives: newAlts });
                      }}
                      className="block w-full px-2 py-1 text-xs rounded border border-slate-300 text-slate-900 outline-none bg-white"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Proposed End</label>
                    <input
                      type="datetime-local"
                      value={alt.end_ts}
                      onChange={(e) => {
                        const newAlts = [...refuseForm.alternatives];
                        newAlts[idx].end_ts = e.target.value;
                        setRefuseForm({ ...refuseForm, alternatives: newAlts });
                      }}
                      className="block w-full px-2 py-1 text-xs rounded border border-slate-300 text-slate-900 outline-none bg-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newAlts = refuseForm.alternatives.filter((_, i) => i !== idx);
                      setRefuseForm({ ...refuseForm, alternatives: newAlts });
                    }}
                    className="p-1 rounded text-rose-500 hover:bg-rose-50 cursor-pointer self-end mb-1"
                    title="Remove alternative"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRefuseModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md cursor-pointer"
              >
                Submit Formal Refusal
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
