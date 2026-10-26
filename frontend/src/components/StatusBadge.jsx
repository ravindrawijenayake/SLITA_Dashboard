import React from 'react';

export function StatusBadge({ status }) {
  const map = {
    PLANNING: { bg: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', label: 'Planning' },
    IN_PROGRESS: { bg: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500', label: 'In Progress' },
    REVIEW: { bg: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500', label: 'Review' },
    COMPLETED: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Completed' },
    ON_HOLD: { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400', label: 'On Hold' },
    ACTIVE: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Active' },
    INACTIVE: { bg: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500', label: 'Inactive' },
  };

  const item = map[status] || { bg: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400', label: status };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${item.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`}></span>
      {item.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const map = {
    CRITICAL: { bg: 'bg-red-50 text-red-700 border-red-200', label: 'Critical' },
    HIGH: { bg: 'bg-orange-50 text-orange-700 border-orange-200', label: 'High' },
    MEDIUM: { bg: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Medium' },
    LOW: { bg: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Low' },
  };

  const item = map[priority] || { bg: 'bg-slate-100 text-slate-600 border-slate-200', label: priority };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border uppercase tracking-wider ${item.bg}`}>
      {item.label}
    </span>
  );
}

export function RoleBadge({ role }) {
  const map = {
    SUPER_ADMIN: { bg: 'bg-indigo-900 text-indigo-100', label: 'Super Admin' },
    EXECUTIVE: { bg: 'bg-blue-800 text-blue-100', label: 'Executive / DG' },
    HEAD_OF_DEPT: { bg: 'bg-emerald-800 text-emerald-100', label: 'Head of Dept' },
    PROJECT_LEAD: { bg: 'bg-sky-800 text-sky-100', label: 'Project Lead' },
    STAFF: { bg: 'bg-slate-700 text-slate-100', label: 'Staff' },
  };

  const item = map[role] || { bg: 'bg-slate-700 text-slate-100', label: role };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold tracking-wide ${item.bg}`}>
      {item.label}
    </span>
  );
}
