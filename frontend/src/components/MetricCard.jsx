import React from 'react';

export function MetricCard({ title, value, subtext, icon: Icon, color = 'blue', trend, progress }) {
  const colorStyles = {
    blue: { bg: 'bg-sky-50 text-sky-600', border: 'border-sky-100', progress: 'bg-sky-500' },
    emerald: { bg: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100', progress: 'bg-emerald-500' },
    amber: { bg: 'bg-amber-50 text-amber-600', border: 'border-amber-100', progress: 'bg-amber-500' },
    indigo: { bg: 'bg-indigo-50 text-indigo-600', border: 'border-indigo-100', progress: 'bg-indigo-500' },
    rose: { bg: 'bg-rose-50 text-rose-600', border: 'border-rose-100', progress: 'bg-rose-500' },
  };

  const scheme = colorStyles[color] || colorStyles.blue;

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-slate-900 tracking-tight">{value}</h3>
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-lg ${scheme.bg} ${scheme.border} border`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {subtext && <p className="text-xs text-slate-500 mt-2.5 flex items-center gap-1.5">{subtext}</p>}

      {progress !== undefined && (
        <div className="mt-3">
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full ${scheme.progress} transition-all duration-500 rounded-full`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
