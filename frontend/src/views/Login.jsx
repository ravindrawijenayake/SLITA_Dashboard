import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, Lock, Mail, ArrowRight, UserCheck, AlertCircle, KeyRound, Building2 } from 'lucide-react';

export function Login() {
  const { login, switchProfile, quickProfiles, setAuthMode } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isEmailValid = /^[a-zA-Z0-9._%+-]+@slita\.ac\.lk$/i.test(email);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!isEmailValid) {
      setError('Institutional domain violation: You must provide a valid SLITA institutional email address ending with @slita.ac.lk');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your institutional credentials.');
    } finally {
      setLoading(false);
    }
  }

  function handleQuickLogin(profile) {
    setEmail(profile.email);
    setPassword('Password123!');
    switchProfile(profile.id);
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white p-1 shadow-2xl shadow-sky-500/30 mb-2">
            <img
              src="/slita-logo.png"
              alt="SLITA Official Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            SLITA Information System
          </h1>
          <p className="text-xs text-slate-400">
            Sri Lanka Institute of Textile & Apparel • Ministry of Industry
          </p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80 text-[11px] text-sky-400 font-medium mt-1">
            <Shield className="w-3.5 h-3.5" />
            <span>Institutional Access Gateway (@slita.ac.lk)</span>
          </div>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-slate-100">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Official Sign In</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your verified SLITA email credentials to access your official dashboard.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Official SLITA Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@slita.ac.lk"
                  required
                  className={`block w-full pl-9 pr-3 py-2 text-xs rounded-lg border transition-all outline-none ${
                    email && !isEmailValid
                      ? 'border-rose-300 focus:border-rose-500 bg-rose-50/20 text-rose-900'
                      : 'border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-slate-900'
                  }`}
                />
              </div>
              {email && !isEmailValid && (
                <p className="text-[10px] text-rose-600 mt-1">
                  Must end with official domain: <strong>@slita.ac.lk</strong>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <span className="text-[10px] text-slate-400">Default: Password123!</span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="block w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-slate-900 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl shadow-md text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to Institutional Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">New officer or staff member?</span>
            <button
              onClick={() => setAuthMode('register')}
              className="font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
            >
              Register Account &rarr;
            </button>
          </div>
        </div>

        {/* Quick Persona Switcher for Evaluation */}
        <div className="mt-6 bg-slate-800/90 rounded-2xl p-4 border border-slate-700 shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-sky-400" />
              <span className="text-xs font-bold text-white tracking-wide">
                Instant Evaluation Switcher
              </span>
            </div>
            <span className="text-[10px] text-slate-400">One-click role testing</span>
          </div>
          <p className="text-[11px] text-slate-400 mb-3">
            Select an institutional profile to preview permissions, hierarchy visibility, and report generation limits:
          </p>

          <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
            {quickProfiles.slice(0, 8).map((p) => (
              <button
                key={p.id}
                onClick={() => handleQuickLogin(p)}
                className="text-left p-2 rounded-lg bg-slate-700/60 hover:bg-slate-700 border border-slate-600/70 transition-all cursor-pointer"
              >
                <div className="text-[11px] font-bold text-white truncate">{p.full_name}</div>
                <div className="text-[10px] text-sky-300 truncate">{p.designation}</div>
                <div className="text-[9px] text-slate-400 font-mono truncate">{p.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
