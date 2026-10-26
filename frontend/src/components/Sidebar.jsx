import {
  BarChart3,
  Building2,
  Users,
  FolderGit2,
  FileCheck2,
  CheckSquare,
  Printer,
  ShieldCheck,
  Target,
  GraduationCap,
  Database,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Sidebar({ currentView, setCurrentView }) {
  const { currentUser, isSuperAdmin, isChairman, isDG, isExecutiveDirector, isDeptHead } = useAuth();

  const isDGOrChair = isDG || isChairman || (currentUser?.rank_level >= 9);
  const isManager   = isDGOrChair || isExecutiveDirector || isDeptHead;

  // ── Navigation items with role-based access rules ──────────────────────────
  // `show` controls visibility; if falsy, the item is hidden.
  const navigation = [
    {
      id: 'cockpit',
      name: 'Executive Visibility',
      description: 'Institutional KPIs & Wing Metrics',
      icon: BarChart3,
      badge: isDGOrChair ? 'DG/Chair' : null,
      show: true, // everyone sees the dashboard
    },
    {
      id: 'admin_hub',
      name: 'Super Admin Hub',
      description: 'Update Staff, Projects, Depts & Courses',
      icon: ShieldCheck,
      badge: 'Super Admin',
      show: isSuperAdmin, // strictly Super Admin
    },
    {
      id: 'kpis',
      name: 'KPI & Incentives',
      description: 'PBIS Ranking & Target Tracking',
      icon: Target,
      badge: 'PBIS',
      show: true, // all staff can view their KPIs
    },
    {
      id: 'training',
      name: 'Training & Courses',
      description: 'Core Mandate & Financials',
      icon: GraduationCap,
      badge: 'Revenue',
      show: true, // all staff see training; financial details are gated inside
    },
    {
      id: 'tasks',
      name: 'Task & Performance',
      description: 'Officer Progress & Subordinate Tasks',
      icon: CheckSquare,
      badge: 'Core',
      show: true, // all staff see their own tasks
    },
    {
      id: 'reports',
      name: 'Formal Report Center',
      description: 'PDF Export & Cadre Evaluation',
      icon: Printer,
      badge: 'Formal PDF',
      show: isDGOrChair || isExecutiveDirector, // only management-level
    },
    {
      id: 'org',
      name: 'Wings & Departments',
      description: 'SLITA Institutional Structure',
      icon: Building2,
      badge: isSuperAdmin ? 'Admin' : null,
      show: isManager, // HoDs and above
    },
    {
      id: 'iam',
      name: 'Staff & IAM Directory',
      description: 'Personnel Cadres & Authority',
      icon: Users,
      badge: isSuperAdmin ? 'Super Admin' : null,
      show: isManager, // HoDs and above can view; edit locked behind isSuperAdmin inside the view
    },
    {
      id: 'projects',
      name: 'Project Portfolio',
      description: 'Tracking & Strategic Allocations',
      icon: FolderGit2,
      show: isManager, // managers and above
    },
    {
      id: 'audit',
      name: 'Immutable Audit Trail',
      description: 'Undeletable Security Log Space',
      icon: FileCheck2,
      badge: 'Undeletable',
      show: isSuperAdmin || isDGOrChair,
    },
    {
      id: 'database',
      name: 'Database Studio',
      description: 'DG Super Admin SQL & Records',
      icon: Database,
      badge: 'Super Admin',
      show: isSuperAdmin, // strictly Super Admin only
    },
  ];

  const visibleNav = navigation.filter((item) => item.show);

  return (
    <aside className="w-64 bg-white border-r border-slate-200/90 flex flex-col shrink-0 min-h-[calc(100vh-4rem)] print:hidden">
      {/* Navigation Group */}
      <div className="p-4 space-y-1">
        <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
          Institutional Modules
        </p>

        {visibleNav.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
              <div className="flex-1 truncate">
                <div className="flex items-center justify-between">
                  <span className="text-xs">{item.name}</span>
                  {item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider ${
                        isActive ? 'bg-sky-500/20 text-sky-300' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className={`text-[10px] truncate ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Role Status Footer */}
      <div className="mt-auto p-4 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center gap-2 text-xs text-slate-700">
          <ShieldCheck className="w-4 h-4 text-sky-600" />
          <span className="font-bold">
            {isSuperAdmin ? 'Super Admin' : isDGOrChair ? 'Executive Authority' : isExecutiveDirector ? 'Director' : isDeptHead ? 'HoD Access' : 'Staff Access'}
          </span>
        </div>
        <p className="text-[10px] text-slate-500 mt-1 leading-normal">
          {isSuperAdmin
            ? 'Super Admin Authority Active — reserved for DG & dedicated IT Officer.'
            : isDGOrChair
            ? 'Executive Governance Mode — full institutional visibility enabled.'
            : isExecutiveDirector
            ? 'Director Mode — department management and reporting enabled.'
            : isDeptHead
            ? 'HoD Mode — departmental oversight and task delegation enabled.'
            : 'Staff Mode — personal tasks, KPIs and training visible.'}
        </p>
        <div className="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[10px] text-slate-600">
          <span>Hierarchy Rank:</span>
          <span className="font-bold text-sky-700">Level {currentUser?.rank_level || 3}/10</span>
        </div>
      </div>
    </aside>
  );
}
