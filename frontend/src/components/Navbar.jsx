import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Database, ChevronDown, Check, LogOut, User, KeyRound, Sparkles, Building, Bell, CheckCheck, Clock } from 'lucide-react';
import { RoleBadge } from './StatusBadge';
import api from '../services/api';

export function Navbar() {
  const { currentUser, quickProfiles, switchProfile, logout, isSuperAdmin, isChairman, isDG, isITAdmin } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/tasks/notifications?limit=8');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unread_count || 0);
    } catch (err) {
      // silently fail in background
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 25000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/tasks/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/tasks/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white p-0.5 flex items-center justify-center shadow-md shrink-0">
              <img
                src="/slita-logo.png"
                alt="SLITA"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-white">SLITA</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-950 text-sky-400 font-semibold border border-sky-800">
                  SIS v2.0
                </span>
                {isSuperAdmin && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold uppercase tracking-wider">
                    Super Admin
                  </span>
                )}
                {isChairman && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold uppercase tracking-wider">
                    Chairman
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">Sri Lanka Institute of Textile & Apparel</p>
            </div>
          </div>

          {/* Center: System Status */}
          <div className="hidden md:flex items-center gap-4 text-xs text-slate-300">
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-full border border-slate-700">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <Database className="w-3.5 h-3.5 text-slate-400" />
              <span>PostgreSQL Engine: <strong className="text-emerald-400 font-semibold">Active</strong></span>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-full border border-slate-700 text-slate-400">
              <Shield className="w-3.5 h-3.5 text-sky-400" />
              <span>Domain: <strong className="text-sky-300 font-mono">@slita.ac.lk</strong></span>
            </div>
          </div>

          {/* Right: Notifications & Persona Switcher */}
          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  if (dropdownOpen) setDropdownOpen(false);
                }}
                className="relative p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Allocation & System Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50 text-slate-800 animate-in fade-in duration-150">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-slate-900">Task Notifications</span>
                      {unreadCount > 0 && (
                        <span className="text-[10px] bg-rose-100 text-rose-700 font-semibold px-2 py-0.5 rounded-full">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[11px] text-sky-600 hover:text-sky-800 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3 h-3" /> Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No notifications yet
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.id}
                          onClick={() => !n.is_read && handleMarkRead(n.id)}
                          className={`p-3 text-left transition-colors cursor-pointer ${
                            !n.is_read ? 'bg-sky-50/60 hover:bg-sky-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={`text-xs font-semibold ${!n.is_read ? 'text-sky-950 font-bold' : 'text-slate-800'}`}>
                              {n.title}
                            </span>
                            {!n.is_read && (
                              <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0 mt-1"></span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                            {n.message}
                          </p>
                          <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400">
                            <Clock className="w-3 h-3" />
                            <span>{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}</span>
                            {n.allocation_status && (
                              <span className="px-1.5 py-0.2 bg-slate-200 text-slate-700 rounded font-medium">
                                {n.allocation_status}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Persona Switcher & Account Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setDropdownOpen(!dropdownOpen);
                  if (notifOpen) setNotifOpen(false);
                }}
                className="flex items-center gap-3 p-1.5 pr-3 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 transition-all text-left cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-sky-600/30 border border-sky-500/40 flex items-center justify-center text-sky-400 font-bold text-sm">
                  {currentUser?.full_name ? currentUser.full_name.charAt(0) : 'U'}
                </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white">{currentUser?.full_name || 'Loading...'}</span>
                  <span className="text-[10px] font-mono px-1 rounded bg-slate-700 text-slate-300">
                    L{currentUser?.rank_level || 3}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate max-w-[160px]">
                  {currentUser?.designation || 'Institutional Officer'}
                </p>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {/* Dropdown */}
            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-84 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50 text-slate-800 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Active User Card */}
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Current Active Officer
                    </span>
                    <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full border border-sky-200">
                      Rank {currentUser?.rank_level}/10
                    </span>
                  </div>
                  <div className="font-bold text-xs text-slate-900 mt-1">{currentUser?.full_name}</div>
                  <div className="text-[11px] text-slate-600">{currentUser?.designation}</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">{currentUser?.email}</div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    Cadre: <strong>{currentUser?.salary_cadre || 'Standard'}</strong> • Dept: <strong>{currentUser?.department_name || currentUser?.wing_name || 'General'}</strong>
                  </div>
                </div>

                {/* Persona Switcher List */}
                <div className="px-4 py-1.5 border-b border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Quick Role / Persona Testing
                  </p>
                </div>

                <div className="max-h-60 overflow-y-auto py-1 divide-y divide-slate-50">
                  {quickProfiles.map((profile) => {
                    const isSelected = currentUser?.id === profile.id;
                    return (
                      <button
                        key={profile.id}
                        onClick={() => {
                          switchProfile(profile.id);
                          setDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2 hover:bg-slate-50 flex items-start justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-sky-50/70' : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-900">{profile.full_name}</span>
                            {isSelected && <Check className="w-3 h-3 text-sky-600" />}
                          </div>
                          <p className="text-[10px] text-slate-500">{profile.designation}</p>
                          <span className="text-[9px] text-slate-400 font-mono">
                            Rank {profile.rank_level} • {profile.department_name || profile.wing_name || 'Executive'}
                          </span>
                        </div>
                        <RoleBadge role={profile.role_name} />
                      </button>
                    );
                  })}
                </div>

                {/* Log Out Button */}
                <div className="p-2 border-t border-slate-100 bg-slate-50">
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out of Institutional Session</span>
                  </button>
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
