import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { MetricCard } from '../components/MetricCard';
import { Modal } from '../components/Modal';
import {
  GraduationCap,
  BookOpen,
  DollarSign,
  Users,
  Clock,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  FileText,
  Calendar,
  Layers,
  Building2,
  TrendingUp,
  Percent,
  PlayCircle,
  Award,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

export function TrainingCenter() {
  const { currentUser, isSuperAdmin, isChairman, isDG } = useAuth();
  const [courses, setCourses] = useState([]);
  const [financials, setFinancials] = useState({ by_coordinator: [], totals: {} });
  const [departments, setDepartments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('courses'); // 'courses' | 'financials' | 'sessions'

  // Selected filters
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseSessions, setCourseSessions] = useState([]);

  // Form states
  const [courseFormData, setCourseFormData] = useState({
    code: '',
    title: '',
    category: 'National Diploma',
    department_id: '',
    coordinator_id: '',
    duration_hours: '',
    target_students: '',
    enrolled_students: '',
    fee_per_student: '',
    start_date: '',
    end_date: '',
    status: 'IN_PROGRESS'
  });

  const [sessionFormData, setSessionFormData] = useState({
    session_date: new Date().toISOString().split('T')[0],
    hours_delivered: '',
    topics_covered: '',
    attendance_count: '',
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
      const [coursesRes, finRes, deptsRes, staffRes] = await Promise.all([
        api.get('/courses'),
        api.get('/courses/financials'),
        api.get('/departments'),
        api.get('/users')
      ]);

      setCourses(coursesRes.data || []);
      setFinancials(finRes.data || { by_coordinator: [], totals: {} });
      setDepartments(deptsRes.data || []);
      setStaffList(staffRes.data || []);
    } catch (err) {
      console.error('Error fetching training center data:', err);
    } finally {
      setLoading(false);
    }
  }

  // Create Course Submit
  async function handleCreateCourse(e) {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    try {
      await api.post('/courses', {
        ...courseFormData,
        duration_hours: parseInt(courseFormData.duration_hours, 10) || 0,
        target_students: parseInt(courseFormData.target_students, 10) || 0,
        enrolled_students: parseInt(courseFormData.enrolled_students, 10) || 0,
        fee_per_student: parseFloat(courseFormData.fee_per_student) || 0,
      });

      setActionSuccess(`New training course "${courseFormData.title}" successfully registered.`);
      setShowCreateModal(false);
      setCourseFormData({
        code: '',
        title: '',
        category: 'National Diploma',
        department_id: '',
        coordinator_id: '',
        duration_hours: '',
        target_students: '',
        enrolled_students: '',
        fee_per_student: '',
        start_date: '',
        end_date: '',
        status: 'IN_PROGRESS'
      });
      fetchData();
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to create course');
    }
  }

  // Add Session Progress Submit
  async function handleAddSession(e) {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    try {
      await api.post(`/courses/${selectedCourse.id}/sessions`, {
        session_date: sessionFormData.session_date,
        hours_delivered: parseFloat(sessionFormData.hours_delivered),
        topics_covered: sessionFormData.topics_covered,
        attendance_count: parseInt(sessionFormData.attendance_count, 10) || 0,
        notes: sessionFormData.notes
      });

      setActionSuccess(`Session logged for "${selectedCourse.title}". Progress and hours updated.`);
      setShowSessionModal(false);
      setSelectedCourse(null);
      setSessionFormData({
        session_date: new Date().toISOString().split('T')[0],
        hours_delivered: '',
        topics_covered: '',
        attendance_count: '',
        notes: ''
      });
      fetchData();
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to record course session');
    }
  }

  async function viewSessions(course) {
    setSelectedCourse(course);
    try {
      const res = await api.get(`/courses/${course.id}/sessions`);
      setCourseSessions(res.data || []);
      setActiveTab('sessions');
    } catch (err) {
      console.error('Failed to load course sessions:', err);
    }
  }

  // Currency Formatter
  function formatLkr(amount) {
    const num = parseFloat(amount) || 0;
    return `LKR ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  // Filters
  const filteredCourses = courses.filter(c => {
    const matchesDept = selectedDept === 'ALL' || c.department_id === selectedDept;
    const matchesStatus = selectedStatus === 'ALL' || c.status === selectedStatus;
    const matchesPeriod = (!startDate || (c.end_date || '2026-12-31') >= startDate) &&
                          (!endDate || (c.start_date || '2026-01-01') <= endDate);
    const matchesSearch = !searchQuery ||
      c.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.coordinator_name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesStatus && matchesPeriod && matchesSearch;
  });

  // Calculate totals
  const totalCoursesCount = courses.length;
  const activeCoursesCount = courses.filter(c => c.status === 'IN_PROGRESS').length;
  const grandTotalStudents = courses.reduce((acc, curr) => acc + (parseInt(curr.enrolled_students, 10) || 0), 0);
  const grandTotalRevenue = financials.totals?.grand_total_revenue || 0;
  const totalHoursDelivered = courses.reduce((acc, curr) => acc + (parseFloat(curr.total_hours_delivered) || 0), 0);

  // Check if current user is from DO or Admin section (restricted from planning courses per requirement)
  const isDOOrAdmin = currentUser?.department_code === 'ADMIN' || currentUser?.role_name === 'DIRECTOR_OPERATIONS';
  const canPlanCourse = (isSuperAdmin || isDG || isChairman || currentUser?.rank_level >= 4) && !isDOOrAdmin;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-sky-950 to-slate-900 text-white p-6 rounded-2xl shadow-xl border border-sky-900/50">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/30 text-sky-300 border border-sky-400/30 uppercase tracking-widest">
              SLITA Core Mandate
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 uppercase tracking-widest flex items-center gap-1">
              <DollarSign className="w-3 h-3" /> Financial Contribution Tracking
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <GraduationCap className="w-7 h-7 text-sky-400" />
            Teaching & Training Operations Center
          </h1>
          <p className="text-xs text-sky-200/80 mt-1">
            Planning, session tracking, student enrollments, and accounts division financial contribution tracking cascading to supervisor performance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700/80 rounded-xl text-xs font-semibold cursor-pointer transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>

          {canPlanCourse && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-sky-500/20 cursor-pointer transition-all"
            >
              <Plus className="w-4 h-4" /> Plan & Start New Course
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

      {/* Institutional Training Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Active Training Programmes"
          value={activeCoursesCount}
          subtitle={`${totalCoursesCount} total planned & completed`}
          icon={BookOpen}
          color="sky"
        />
        <MetricCard
          title="Students Enrolled"
          value={grandTotalStudents}
          subtitle="Across technical & academic wings"
          icon={Users}
          color="indigo"
        />
        <MetricCard
          title="Training Revenue Generated"
          value={formatLkr(grandTotalRevenue)}
          subtitle="Total course tuition generated"
          icon={DollarSign}
          color="emerald"
        />
        <MetricCard
          title="Training Hours Delivered"
          value={`${totalHoursDelivered} hrs`}
          subtitle="Verified through session logs"
          icon={Clock}
          color="amber"
        />
      </div>

      {/* Tabs and Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between border-b border-slate-200 px-6 py-3 gap-3 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('courses')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'courses'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Course Catalog & Progress ({filteredCourses.length})
            </button>
            <button
              onClick={() => setActiveTab('financials')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'financials'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              Accounts & Coordinator Financials ({financials.by_coordinator?.length || 0})
            </button>
            {selectedCourse && (
              <button
                onClick={() => setActiveTab('sessions')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'sessions'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Sessions Log ({selectedCourse.code})
              </button>
            )}
            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'calendar'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Course Calendar
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search course or coordinator..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 w-48"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
              <span className="text-[10px] font-bold text-slate-500 uppercase">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 font-semibold focus:outline-none cursor-pointer"
              />
              <span className="text-[10px] font-bold text-slate-500 uppercase ml-1">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="text-xs bg-white border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 font-semibold focus:outline-none cursor-pointer"
              />
              {(startDate || endDate) && (
                <button
                  onClick={() => { setStartDate(''); setEndDate(''); }}
                  className="text-[10px] text-sky-600 font-bold hover:underline ml-1 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="ALL">All Departments</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            >
              <option value="ALL">All Statuses</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="PLANNED">PLANNED</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="ON_HOLD">ON_HOLD</option>
            </select>
          </div>
        </div>

        {/* TAB 1: Courses Catalog & Progress */}
        {activeTab === 'courses' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Code & Course Title</th>
                  <th className="py-3 px-4">Department & Wing</th>
                  <th className="py-3 px-4">Course Coordinator</th>
                  <th className="py-3 px-4 text-center">Enrollment</th>
                  <th className="py-3 px-4">Delivery Progress</th>
                  <th className="py-3 px-4">Total Revenue</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No training courses found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((c) => {
                    const progress = parseFloat(c.progress_percentage) || 0;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-700 font-bold rounded">
                              {c.code}
                            </span>
                            <span className="text-[10px] text-sky-700 font-semibold bg-sky-50 px-1.5 py-0.2 rounded border border-sky-100">
                              {c.category}
                            </span>
                          </div>
                          <div className="font-bold text-slate-900 mt-1">{c.title}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{c.department_name}</div>
                          <div className="text-[11px] text-slate-400">{c.wing_name}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{c.coordinator_name}</div>
                          <div className="text-[11px] text-slate-500">{c.coordinator_designation}</div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="font-bold text-slate-900">{c.enrolled_students || 0}</span>
                          <span className="text-slate-400 text-[11px]"> / {c.target_students || 0}</span>
                          <div className="text-[10px] text-slate-400 mt-0.5">Students</div>
                        </td>

                        <td className="py-3.5 px-4 w-44">
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span>{c.total_hours_delivered || 0} / {c.duration_hours} hrs</span>
                            <span className="text-sky-700 font-bold">{progress}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 transition-all duration-500"
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-bold text-emerald-700">
                          {formatLkr(c.total_revenue || 0)}
                          <div className="text-[10px] text-slate-400 font-normal">
                            @{formatLkr(c.fee_per_student)} / st
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            c.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                            c.status === 'IN_PROGRESS' ? 'bg-sky-100 text-sky-800' :
                            c.status === 'PLANNED' ? 'bg-amber-100 text-amber-800' :
                            'bg-slate-100 text-slate-800'
                          }`}>
                            {c.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedCourse(c);
                                setShowSessionModal(true);
                              }}
                              className="text-xs px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <PlayCircle className="w-3 h-3" /> Log Session
                            </button>
                            <button
                              onClick={() => viewSessions(c)}
                              className="text-xs px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                            >
                              Logs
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

        {/* TAB 2: Accounts Division & Coordinator Financials */}
        {activeTab === 'financials' && (
          <div className="p-6 space-y-6">
            <div className="bg-sky-50/60 p-4 rounded-xl border border-sky-100 text-xs text-sky-900 flex items-start gap-3">
              <DollarSign className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sky-950 mb-0.5">Accounts Division & Supervisor Financial Contribution Policy</h4>
                <p className="text-slate-600">
                  Revenue generated by each Course Coordinator directly impacts their annual appraisal, and cascades upwards to their immediate supervisor (HoD / Chief Technologist) and the respective Director.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Course Coordinator</th>
                    <th className="py-3 px-4">Department & Wing</th>
                    <th className="py-3 px-4 text-center">Courses Coordinated</th>
                    <th className="py-3 px-4 text-center">Enrolled Students</th>
                    <th className="py-3 px-4">Total Revenue Generated</th>
                    <th className="py-3 px-4">Active In-Flight Revenue</th>
                    <th className="py-3 px-4">Supervisor Attribution</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {financials.by_coordinator?.map((item, idx) => {
                    const totalRev = parseFloat(item.total_revenue) || 0;
                    const grandTotal = parseFloat(financials.totals?.grand_total_revenue) || 1;
                    const sharePct = ((totalRev / grandTotal) * 100).toFixed(1);

                    return (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{item.coordinator_name}</div>
                          <div className="text-[11px] text-slate-500">{item.coordinator_designation}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-800">{item.department_name}</div>
                          <div className="text-[11px] text-slate-400">{item.wing_name}</div>
                        </td>

                        <td className="py-3.5 px-4 text-center font-bold text-slate-800">
                          {item.total_courses} <span className="text-[11px] text-slate-400 font-normal">({item.active_courses} active)</span>
                        </td>

                        <td className="py-3.5 px-4 text-center font-bold text-indigo-700">
                          {item.total_enrolled}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-emerald-700 text-sm">
                            {formatLkr(item.total_revenue)}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {sharePct}% of institutional training revenue
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-semibold text-slate-700">
                          {formatLkr(item.active_revenue)}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <ShieldCheck className="w-3 h-3" /> Cascades to HoD & Director
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Course Sessions Log */}
        {activeTab === 'sessions' && selectedCourse && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-sky-600" />
                  Session History: {selectedCourse.title} ({selectedCourse.code})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Coordinator: {selectedCourse.coordinator_name} | Total Duration: {selectedCourse.duration_hours} hrs
                </p>
              </div>

              <button
                onClick={() => setShowSessionModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Log Another Session
              </button>
            </div>

            {courseSessions.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No session logs recorded yet for this course. Click "Log Another Session" to record teaching hours.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {courseSessions.map((s) => (
                  <div key={s.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-900 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" /> {s.session_date}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 font-bold text-[11px]">
                          {s.hours_delivered} Hours Delivered
                        </span>
                        {s.attendance_count > 0 && (
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                            {s.attendance_count} Students Present
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-700">{s.topics_covered}</p>
                      {s.notes && (
                        <p className="text-[11px] text-slate-500 italic">Notes: {s.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* TAB: Course Calendar (Weekly / Monthly / Annual) */}
      {activeTab === 'calendar' && (
        <CourseCalendarView
          courses={courses}
          staffList={staffList}
          departments={departments}
          canPlanCourse={canPlanCourse}
          showFeedback={(type, msg) => {
            if (type === 'success') setActionSuccess(msg);
            else setActionError(msg);
          }}
        />
      )}

      {/* Modal: Plan & Start New Course */}
      {showCreateModal && (
        <Modal
          title="Plan & Start SLITA Training Course"
          onClose={() => setShowCreateModal(false)}
        >
          <form onSubmit={handleCreateCourse} className="space-y-4">
            {actionError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Course Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ND-TEX-2026"
                  value={courseFormData.code}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none uppercase font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Course Type / Classification *
                </label>
                <select
                  value={courseFormData.category}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <optgroup label="── NVQ Vocational Qualifications (TVEC Accredited)">
                    <option value="NVQ_LEVEL_2">NVQ Level 2 — Operative / Technician (Basic)</option>
                    <option value="NVQ_LEVEL_3">NVQ Level 3 — Craft / Skilled Operative</option>
                    <option value="NVQ_LEVEL_4">NVQ Level 4 — Supervisory / Junior Technical</option>
                    <option value="NVQ_LEVEL_5">NVQ Level 5 — Advanced Technologist / Team Leader</option>
                    <option value="NVQ_LEVEL_6">NVQ Level 6 — Higher Technical / Managerial</option>
                  </optgroup>
                  <optgroup label="── Diploma Programmes (SLITA Awarded)">
                    <option value="National Diploma">National Diploma in Technology (2 Years)</option>
                    <option value="Professional Diploma">Professional Diploma (1 Year Part-Time)</option>
                    <option value="HIGHER_NATIONAL_DIPLOMA">Higher National Diploma (HND) — 2.5 Years</option>
                  </optgroup>
                  <optgroup label="── Degree & Higher Education (Affiliated)">
                    <option value="BTECH_DEGREE">B.Tech Degree — Bachelor of Technology (3–4 Years)</option>
                    <option value="BSC_DEGREE">B.Sc. Degree — Bachelor of Science (Apparel / Textile)</option>
                    <option value="TOP_UP_DEGREE">Top-Up Degree Programme (1 Year, for HND Holders)</option>
                  </optgroup>
                  <optgroup label="── Short Courses & Industry Training">
                    <option value="SHORT_COURSE">Short Course (1–3 Months, Skills Focused)</option>
                    <option value="CERTIFICATE_COURSE">Certificate Course (3–6 Months)</option>
                    <option value="Corporate Workshop">Corporate Workshop / Industry Intensive</option>
                  </optgroup>
                  <optgroup label="── Customised & Bespoke">
                    <option value="CUSTOMISED_INDUSTRY">Customised Industry Training (Bespoke)</option>
                    <option value="REFRESHER_PROGRAMME">Refresher / Upgrading Programme</option>
                    <option value="EXECUTIVE_DEVELOPMENT">Executive Development Programme (EDP)</option>
                  </optgroup>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Course Title *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. National Diploma in Textile Manufacturing & Quality Assurance"
                value={courseFormData.title}
                onChange={(e) => setCourseFormData(prev => ({ ...prev, title: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Department *
                </label>
                <select
                  required
                  value={courseFormData.department_id}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, department_id: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="">Select Department...</option>
                  {departments
                    .filter(d => !['ADMIN', 'ACCOUNTS', 'PROCUREMENT'].includes(d.code))
                    .map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Course Coordinator *
                </label>
                <select
                  required
                  value={courseFormData.coordinator_id}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, coordinator_id: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="">Select Coordinator...</option>
                  {staffList.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.designation})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Total Duration (Hours) *
                </label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 120"
                  value={courseFormData.duration_hours}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, duration_hours: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Target Students
                </label>
                <input
                  type="number"
                  placeholder="e.g. 30"
                  value={courseFormData.target_students}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, target_students: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Enrolled Students
                </label>
                <input
                  type="number"
                  placeholder="e.g. 25"
                  value={courseFormData.enrolled_students}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, enrolled_students: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Fee Per Student (LKR) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. 45000"
                  value={courseFormData.fee_per_student}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, fee_per_student: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Status
                </label>
                <select
                  value={courseFormData.status}
                  onChange={(e) => setCourseFormData(prev => ({ ...prev, status: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="PLANNED">PLANNED</option>
                  <option value="COMPLETED">COMPLETED</option>
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer"
              >
                Start & Register Course
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal: Log Course Session Progress */}
      {showSessionModal && selectedCourse && (
        <Modal
          title={`Log Session Progress: ${selectedCourse.title}`}
          onClose={() => {
            setShowSessionModal(false);
            setSelectedCourse(null);
          }}
        >
          <form onSubmit={handleAddSession} className="space-y-4">
            {actionError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <div className="p-3 bg-sky-50/60 rounded-xl border border-sky-200 text-xs space-y-1">
              <div className="flex justify-between font-bold text-sky-950">
                <span>Course:</span>
                <span>{selectedCourse.code} - {selectedCourse.title}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Total Delivered:</span>
                <span className="font-semibold text-sky-700">{selectedCourse.total_hours_delivered || 0} / {selectedCourse.duration_hours} hrs</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Session Date *
                </label>
                <input
                  type="date"
                  required
                  value={sessionFormData.session_date}
                  onChange={(e) => setSessionFormData(prev => ({ ...prev, session_date: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Hours Delivered *
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  placeholder="e.g. 3.0"
                  value={sessionFormData.hours_delivered}
                  onChange={(e) => setSessionFormData(prev => ({ ...prev, hours_delivered: e.target.value }))}
                  className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Topics & Practical Modules Covered *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Module 3: Dyeing kinetics & spectrophotometric color measurement"
                value={sessionFormData.topics_covered}
                onChange={(e) => setSessionFormData(prev => ({ ...prev, topics_covered: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Attendance Count
              </label>
              <input
                type="number"
                placeholder="e.g. 24"
                value={sessionFormData.attendance_count}
                onChange={(e) => setSessionFormData(prev => ({ ...prev, attendance_count: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Coordinator Observations & Laboratory Notes
              </label>
              <textarea
                rows={2}
                placeholder="Lab machine availability, student practical assignments completed..."
                value={sessionFormData.notes}
                onChange={(e) => setSessionFormData(prev => ({ ...prev, notes: e.target.value }))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowSessionModal(false);
                  setSelectedCourse(null);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer"
              >
                Record Session & Update Hours
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// COURSE CALENDAR VIEW COMPONENT
// Weekly / Monthly / Annual views + Timetable Allocation info
// ═══════════════════════════════════════════════════════════════════════════════
function CourseCalendarView({ courses, staffList, departments, canPlanCourse, showFeedback }) {
  const [calendarView, setCalendarView] = useState('weekly'); // 'weekly' | 'monthly' | 'annual'
  const [calendarData, setCalendarData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filterDept, setFilterDept] = useState('');

  useEffect(() => {
    loadCalendar(calendarView);
  }, [calendarView]);

  async function loadCalendar(view) {
    setLoading(true);
    try {
      const res = await api.get(`/timetables/calendar?view=${view}`);
      setCalendarData(res.data);
    } catch (err) {
      console.error('Calendar load error:', err);
    } finally {
      setLoading(false);
    }
  }

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const WEEKDAYS = DAYS.slice(0, 5);
  const WEEKENDS = DAYS.slice(5, 7);

  const courseTypeLabels = {
    NVQ_LEVEL_2: 'NVQ L2', NVQ_LEVEL_3: 'NVQ L3', NVQ_LEVEL_4: 'NVQ L4',
    NVQ_LEVEL_5: 'NVQ L5', NVQ_LEVEL_6: 'NVQ L6',
    'National Diploma': 'Nat. Dip.', HIGHER_NATIONAL_DIPLOMA: 'HND',
    BTECH_DEGREE: 'B.Tech', BSC_DEGREE: 'B.Sc.', TOP_UP_DEGREE: 'Top-Up',
    SHORT_COURSE: 'Short', CERTIFICATE_COURSE: 'Cert.',
    'Corporate Workshop': 'Workshop', CUSTOMISED_INDUSTRY: 'Custom',
    'Professional Diploma': 'Prof. Dip.', REFRESHER_PROGRAMME: 'Refresher',
    EXECUTIVE_DEVELOPMENT: 'EDP'
  };

  const courseBgColors = [
    'bg-sky-100 border-sky-300 text-sky-900',
    'bg-indigo-100 border-indigo-300 text-indigo-900',
    'bg-emerald-100 border-emerald-300 text-emerald-900',
    'bg-amber-100 border-amber-300 text-amber-900',
    'bg-purple-100 border-purple-300 text-purple-900',
    'bg-rose-100 border-rose-300 text-rose-900',
  ];

  const slots = calendarData?.slots || [];
  const metrics = calendarData?.metrics || {};
  const allCourses = calendarData?.courses || courses || [];

  // Build slot map: dayOfWeek → slots[]
  const slotsByDay = {};
  DAYS.forEach(d => { slotsByDay[d.toUpperCase()] = []; });
  slots.forEach(slot => {
    const key = slot.day_of_week?.toUpperCase();
    if (slotsByDay[key]) slotsByDay[key].push(slot);
  });

  const filteredCourses = filterDept
    ? allCourses.filter(c => c.department_id === filterDept)
    : allCourses;

  return (
    <div className="space-y-6">
      {/* Calendar Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border-b border-slate-200 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">SLITA Course Calendar & Timetable</h3>
              <p className="text-[11px] text-slate-500">Weekly / Monthly / Annual schedule with room & faculty allocations</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {['weekly', 'monthly', 'annual'].map(v => (
              <button
                key={v}
                onClick={() => setCalendarView(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer capitalize ${
                  calendarView === v
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {v}
              </button>
            ))}
            <button
              onClick={() => loadCalendar(calendarView)}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        {metrics && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-slate-50/30 border-b border-slate-100">
            <div className="bg-white rounded-xl border border-slate-200 p-3 text-center">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Total Allocated Slots</div>
              <div className="text-xl font-bold text-sky-700">{metrics.totalAllocatedSlots || slots.length}</div>
            </div>
            <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-3 text-center">
              <div className="text-[11px] font-bold text-emerald-700 uppercase">Weekday Classes</div>
              <div className="text-xl font-bold text-emerald-900">{metrics.weekdayCount || 0}</div>
            </div>
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-3 text-center">
              <div className="text-[11px] font-bold text-amber-700 uppercase">Weekend Classes</div>
              <div className="text-xl font-bold text-amber-900">{metrics.weekendCount || 0}</div>
            </div>
            <div className="bg-indigo-50 rounded-xl border border-indigo-200 p-3 text-center">
              <div className="text-[11px] font-bold text-indigo-700 uppercase">Active Programmes</div>
              <div className="text-xl font-bold text-indigo-900">{filteredCourses.filter(c => c.status === 'IN_PROGRESS' || c.status === 'ACTIVE').length}</div>
            </div>
          </div>
        )}

        {/* Weekly Grid */}
        {calendarView === 'weekly' && (
          <div className="p-4">
            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-400 gap-2 text-sm">
                <RefreshCw className="w-4 h-4 animate-spin text-sky-500" />
                Loading weekly timetable...
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Weekday Schedule */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-slate-900 text-white tracking-widest">
                      Weekdays (Mon – Fri)
                    </span>
                  </div>
                  <div className="space-y-2">
                    {WEEKDAYS.map((day) => {
                      const daySlots = slotsByDay[day.toUpperCase()] || [];
                      return (
                        <div key={day} className="border border-slate-200 rounded-xl overflow-hidden">
                          <div className="bg-slate-800 text-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider">
                            {day}
                          </div>
                          {daySlots.length === 0 ? (
                            <div className="px-3 py-2 text-[11px] text-slate-400 italic">No classes scheduled</div>
                          ) : (
                            <div className="divide-y divide-slate-100">
                              {daySlots.map((slot, idx) => (
                                <div key={slot.id || idx} className={`px-3 py-2 flex items-center gap-2 border-l-4 ${courseBgColors[idx % courseBgColors.length]} border`}>
                                  <div className="shrink-0">
                                    <div className="text-[10px] font-mono font-bold text-slate-700">
                                      {slot.start_time?.slice(0,5)} – {slot.end_time?.slice(0,5)}
                                    </div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-bold text-xs text-slate-900 truncate">{slot.course_title || slot.topic || '—'}</div>
                                    <div className="text-[10px] text-slate-600 truncate">
                                      {slot.classroom_name && <span>🏛️ {slot.classroom_name} · </span>}
                                      {slot.lecturer_name && <span>👨‍🏫 {slot.lecturer_name}</span>}
                                    </div>
                                  </div>
                                  {slot.course_type && (
                                    <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/70 border border-current">
                                      {courseTypeLabels[slot.course_type] || slot.course_type}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Weekend Schedule */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase bg-amber-600 text-white tracking-widest">
                      Weekends (Sat – Sun)
                    </span>
                  </div>
                  <div className="space-y-2">
                    {WEEKENDS.map((day) => {
                      const daySlots = slotsByDay[day.toUpperCase()] || [];
                      return (
                        <div key={day} className="border border-amber-200 rounded-xl overflow-hidden">
                          <div className="bg-amber-700 text-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider">
                            {day}
                          </div>
                          {daySlots.length === 0 ? (
                            <div className="px-3 py-2 text-[11px] text-slate-400 italic">No weekend classes</div>
                          ) : (
                            <div className="divide-y divide-amber-50">
                              {daySlots.map((slot, idx) => (
                                <div key={slot.id || idx} className="px-3 py-2 flex items-center gap-2 bg-amber-50/50">
                                  <div className="shrink-0">
                                    <div className="text-[10px] font-mono font-bold text-amber-800">
                                      {slot.start_time?.slice(0,5)} – {slot.end_time?.slice(0,5)}
                                    </div>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-bold text-xs text-slate-900 truncate">{slot.course_title || slot.topic || '—'}</div>
                                    <div className="text-[10px] text-slate-600 truncate">
                                      {slot.classroom_name && <span>🏛️ {slot.classroom_name} · </span>}
                                      {slot.lecturer_name && <span>👨‍🏫 {slot.lecturer_name}</span>}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Faculty Load Summary */}
                  {metrics.facultyLoads && Object.keys(metrics.facultyLoads).length > 0 && (
                    <div className="mt-4 bg-white rounded-xl border border-slate-200 p-4">
                      <h4 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-sky-600" /> Faculty Teaching Load This Week
                      </h4>
                      <div className="space-y-2">
                        {Object.entries(metrics.facultyLoads).map(([name, hours]) => (
                          <div key={name} className="flex items-center gap-2">
                            <div className="text-[11px] font-semibold text-slate-700 w-36 truncate">{name}</div>
                            <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${hours > 20 ? 'bg-rose-500' : hours > 12 ? 'bg-amber-500' : 'bg-sky-500'}`}
                                style={{ width: `${Math.min(100, (hours / 30) * 100)}%` }}
                              />
                            </div>
                            <div className="text-[11px] font-bold text-slate-600 w-12 text-right">{hours} hrs</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Room Utilization */}
                  {metrics.roomUtilizations && Object.keys(metrics.roomUtilizations).length > 0 && (
                    <div className="mt-3 bg-white rounded-xl border border-slate-200 p-4">
                      <h4 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-indigo-600" /> Room & Lab Utilization
                      </h4>
                      <div className="space-y-1.5">
                        {Object.entries(metrics.roomUtilizations).map(([room, count]) => (
                          <div key={room} className="flex items-center gap-2">
                            <div className="text-[10px] font-medium text-slate-600 flex-1 truncate">{room}</div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {count} class{count !== 1 ? 'es' : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Monthly / Annual View: Course Cards */}
        {(calendarView === 'monthly' || calendarView === 'annual') && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                {calendarView === 'monthly' ? 'Monthly Programme Overview' : 'Annual Academic Calendar & Roadmap'}
              </div>
              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              >
                <option value="">All Departments</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-slate-400 gap-2 text-sm">
                <RefreshCw className="w-4 h-4 animate-spin text-sky-500" />
                Loading {calendarView} calendar...
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">No courses found for the selected period.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredCourses.map((c, idx) => {
                  const statusColors = {
                    IN_PROGRESS: 'bg-sky-100 text-sky-800 border-sky-200',
                    ACTIVE: 'bg-sky-100 text-sky-800 border-sky-200',
                    PLANNED: 'bg-amber-50 text-amber-800 border-amber-200',
                    COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
                    ON_HOLD: 'bg-slate-100 text-slate-600 border-slate-200',
                  };
                  const statusCls = statusColors[c.status] || 'bg-slate-100 text-slate-600 border-slate-200';

                  return (
                    <div key={c.id} className={`rounded-xl border-2 p-4 ${courseBgColors[idx % courseBgColors.length]} space-y-2`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-mono font-bold text-slate-600">{c.code}</div>
                          <div className="font-bold text-xs text-slate-900 leading-snug mt-0.5">{c.title}</div>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${statusCls}`}>
                          {c.status || 'PLANNED'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/60 border border-current">
                          {courseTypeLabels[c.course_type] || c.course_type}
                        </span>
                        {c.level && (
                          <span className="text-[10px] text-slate-600">{c.level}</span>
                        )}
                      </div>

                      <div className="text-[11px] text-slate-700 space-y-0.5">
                        <div>👨‍🏫 {c.coordinator_name || '—'}</div>
                        <div>🏛️ {c.department_name || '—'}</div>
                        {c.start_date && (
                          <div>📅 {c.start_date?.slice(0,10)} → {c.end_date?.slice(0,10) || 'Ongoing'}</div>
                        )}
                        <div className="flex items-center gap-3 mt-1">
                          <span>👥 {c.enrolled_participants || c.enrolled_students || 0}/{c.max_participants || c.target_students || '—'} enrolled</span>
                          <span>⏱️ {c.duration_hours || c.duration_hours || 0} hrs</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
