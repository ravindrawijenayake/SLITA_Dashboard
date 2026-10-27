import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Shield, Lock, Mail, ArrowRight, User, Phone, Briefcase, Building, Layers, CheckCircle, AlertCircle } from 'lucide-react';

const DESIGNATION_PRESETS = [
  // Operations Wing
  { title: 'Assistant Director (Administration)', cadre: 'HM 1-1', rank: 7, wingCode: 'OPERATIONS', deptCode: 'ADMIN' },
  { title: 'Administrative Officer', cadre: 'MM 1-2', rank: 6, wingCode: 'OPERATIONS', deptCode: 'ADMIN' },
  { title: 'Management Assistant - HR', cadre: 'MA 1-2', rank: 3, wingCode: 'OPERATIONS', deptCode: 'ADMIN' },
  { title: 'Management Assistant - Transport and Stores', cadre: 'MA 1-2', rank: 3, wingCode: 'OPERATIONS', deptCode: 'ADMIN' },
  { title: 'Accountant', cadre: 'HM 1-1', rank: 7, wingCode: 'OPERATIONS', deptCode: 'ACCOUNTS' },
  { title: 'Accounts Assistant', cadre: 'MM 1-1', rank: 5, wingCode: 'OPERATIONS', deptCode: 'ACCOUNTS' },
  { title: 'Management Assistant - Accounts', cadre: 'MA 1-2', rank: 3, wingCode: 'OPERATIONS', deptCode: 'ACCOUNTS' },
  { title: 'Procurement Officer', cadre: 'HM 1-1', rank: 7, wingCode: 'OPERATIONS', deptCode: 'PROC' },
  { title: 'Management Assistant - Procurement', cadre: 'MA 1-2', rank: 3, wingCode: 'OPERATIONS', deptCode: 'PROC' },
  { title: 'Chief Technologist - Planning', cadre: 'HM 1-1', rank: 7, wingCode: 'OPERATIONS', deptCode: 'PLAN' },
  { title: 'Management Assistant - Planning', cadre: 'MA 1-2', rank: 3, wingCode: 'OPERATIONS', deptCode: 'PLAN' },
  { title: 'Receptionist', cadre: 'Support Cadre', rank: 2, wingCode: 'OPERATIONS', deptCode: 'OPS-SUPP' },
  { title: 'Driver', cadre: 'Support Cadre', rank: 2, wingCode: 'OPERATIONS', deptCode: 'OPS-SUPP' },

  // Training & Technical Wing
  { title: 'Chief Technologist (HM 1-1) - Technical HoD', cadre: 'HM 1-1', rank: 7, wingCode: 'TRAINING_TECH' },
  { title: 'Senior Technologist (MM 1-2)', cadre: 'MM 1-2', rank: 6, wingCode: 'TRAINING_TECH' },
  { title: 'Technologist (MM 1-1)', cadre: 'MM 1-1', rank: 5, wingCode: 'TRAINING_TECH' },
  { title: 'Assistant Technologist (JM)', cadre: 'JM', rank: 4, wingCode: 'TRAINING_TECH' },
  { title: 'Management Assistant (Technical) (MA 2-2)', cadre: 'MA 2-2', rank: 3, wingCode: 'TRAINING_TECH' },
  { title: 'Management Assistant (Non-Technical) (MA 1-2)', cadre: 'MA 1-2', rank: 3, wingCode: 'TRAINING_TECH' },
  { title: 'Workshop Assistant', cadre: 'Support Cadre', rank: 2, wingCode: 'TRAINING_TECH' },
  { title: 'Chief Engineer', cadre: 'HM 1-1', rank: 7, wingCode: 'TRAINING_TECH', deptCode: 'ENG' },
  { title: 'Engineer (IT)', cadre: 'MM 1-2', rank: 6, wingCode: 'TRAINING_TECH', deptCode: 'ENG' },
  { title: 'Assistant Engineer', cadre: 'MM 1-1', rank: 5, wingCode: 'TRAINING_TECH', deptCode: 'ENG' },
  { title: 'Engineering Assistant (IT)', cadre: 'JM', rank: 4, wingCode: 'TRAINING_TECH', deptCode: 'ENG' },
  { title: 'Office Aid', cadre: 'Support Cadre', rank: 1, wingCode: 'TRAINING_TECH', deptCode: 'ENG' },
  { title: 'Management Assistant - Training', cadre: 'MA 1-2', rank: 3, wingCode: 'TRAINING_TECH', deptCode: 'TRAIN' },

  // Academic Wing
  { title: 'Dean - Academic Wing', cadre: 'Executive Dean', rank: 8, wingCode: 'ACADEMIC', deptCode: 'FTAS' },
  { title: 'Head of The Department - Faculty of Textile And Apparel Studies', cadre: 'HM 1-1', rank: 7, wingCode: 'ACADEMIC', deptCode: 'FTAS' },
  { title: 'Registrar', cadre: 'Executive Registrar', rank: 7, wingCode: 'ACADEMIC', deptCode: 'FTAS' },
  { title: 'Senior Lecturer', cadre: 'Academic MM 1-1', rank: 5, wingCode: 'ACADEMIC', deptCode: 'FTAS' },
  { title: 'Lecturer', cadre: 'Academic MM 1-1', rank: 4, wingCode: 'ACADEMIC', deptCode: 'FTAS' },
  { title: 'Academic Consultant / Professor', cadre: 'Consultant MM 1-2', rank: 6, wingCode: 'ACADEMIC', deptCode: 'FTAS' },

  // Audit
  { title: 'Internal Auditor', cadre: 'HM 1-1', rank: 8, wingCode: 'AUDIT', deptCode: 'AUDIT' }
];

export function Register() {
  const { register, setAuthMode } = useAuth();
  const [wings, setWings] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [formData, setFormData] = useState({
    full_name: '',
    employee_id: `SLITA-${Math.floor(1000 + Math.random() * 9000)}`,
    email: '',
    password: '',
    confirm_password: '',
    phone: '',
    designation: DESIGNATION_PRESETS[0].title,
    salary_cadre: DESIGNATION_PRESETS[0].cadre,
    rank_level: DESIGNATION_PRESETS[0].rank,
    wing_id: '',
    department_id: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isEmailValid = /^[a-zA-Z0-9._%+-]+@slita\.ac\.lk$/i.test(formData.email);

  useEffect(() => {
    fetchMetadata();
  }, []);

  async function fetchMetadata() {
    try {
      const [wRes, dRes] = await Promise.all([
        api.get('/departments/wings'),
        api.get('/departments')
      ]);
      setWings(wRes.data);
      setDepartments(dRes.data);

      if (wRes.data.length > 0) {
        setFormData(prev => ({
          ...prev,
          wing_id: wRes.data[0].id,
          department_id: dRes.data.find(d => d.wing_id === wRes.data[0].id)?.id || ''
        }));
      }
    } catch (err) {
      console.error('Error fetching wings/departments:', err);
    } finally {
      setLoadingMeta(false);
    }
  }

  function handleDesignationChange(title) {
    const match = DESIGNATION_PRESETS.find(p => p.title === title);
    if (match) {
      const matchingWing = wings.find(w => w.code === match.wingCode);
      const matchingDept = departments.find(d => d.code === match.deptCode);

      setFormData(prev => ({
        ...prev,
        designation: match.title,
        salary_cadre: match.cadre,
        rank_level: match.rank,
        wing_id: matchingWing ? matchingWing.id : prev.wing_id,
        department_id: matchingDept ? matchingDept.id : prev.department_id
      }));
    } else {
      setFormData(prev => ({ ...prev, designation: title }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!isEmailValid) {
      setError('Institutional email violation: All personnel must register with an official @slita.ac.lk email address.');
      return;
    }

    if (formData.password !== formData.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      await register({
        full_name: formData.full_name,
        employee_id: formData.employee_id,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        designation: formData.designation,
        salary_cadre: formData.salary_cadre,
        wing_id: formData.wing_id,
        department_id: formData.department_id
      });
    } catch (err) {
      setError(err.message || 'Registration failed. Please check form entries.');
    } finally {
      setLoading(false);
    }
  }

  const filteredDepts = departments.filter(d => !formData.wing_id || d.wing_id === formData.wing_id);

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-10 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-xl relative z-10 px-4">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white p-1 shadow-2xl shadow-sky-500/30 mb-2">
            <img
              src="/slita-logo.png"
              alt="SLITA Official Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            SLITA Personnel Registration
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Enroll your institutional credentials into the official SLITA Information System (SIS)
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow-2xl rounded-2xl sm:px-10 border border-slate-100">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Officer Onboarding Form</h2>
              <p className="text-xs text-slate-500">All fields are authenticated against SLITA institutional criteria.</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-bold">
              Rank Level: {formData.rank_level} / 10
            </span>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name (with Initials) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="e.g. Dr. K. M. Perera"
                    className="block w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Employee ID *
                </label>
                <input
                  type="text"
                  required
                  value={formData.employee_id}
                  onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                  placeholder="SLITA-EMP-001"
                  className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-slate-900 outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  SLITA Official Email *
                </label>
                <span className="text-[10px] text-slate-500 font-mono">Domain: @slita.ac.lk</span>
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="initials.surname@slita.ac.lk"
                  className={`block w-full pl-9 pr-3 py-2 text-xs rounded-lg border transition-all outline-none ${formData.email && !isEmailValid
                      ? 'border-rose-300 focus:border-rose-500 bg-rose-50/20 text-rose-900'
                      : 'border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-slate-900'
                    }`}
                />
              </div>
              {formData.email && !isEmailValid && (
                <p className="text-[10px] text-rose-600 mt-1">
                  Invalid email. Official accounts must end with <strong>@slita.ac.lk</strong>
                </p>
              )}
            </div>

            {/* Designation & Cadre Selectors */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Official Designation / Post *
              </label>
              <select
                value={formData.designation}
                onChange={(e) => handleDesignationChange(e.target.value)}
                className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 text-slate-900 outline-none bg-white"
              >
                {DESIGNATION_PRESETS.map((p, idx) => (
                  <option key={idx} value={p.title}>
                    {p.title} ({p.cadre} • Rank {p.rank})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Institutional Wing
                </label>
                <select
                  value={formData.wing_id}
                  onChange={(e) => setFormData({ ...formData, wing_id: e.target.value })}
                  className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 text-slate-900 outline-none bg-white"
                >
                  {wings.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={formData.department_id}
                  onChange={(e) => setFormData({ ...formData, department_id: e.target.value })}
                  className="block w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 text-slate-900 outline-none bg-white"
                >
                  <option value="">-- No Direct Department / Wing Staff --</option>
                  {filteredDepts.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="block w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={formData.confirm_password}
                    onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
                    placeholder="••••••••"
                    className="block w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 text-slate-900 outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+94 11 263 2406"
                  className="block w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 text-slate-900 outline-none"
                />
              </div>
            </div>

            {/* Cadre & Security Classification Preview */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Assigned Cadre Scale</span>
                <span className="font-semibold text-slate-800">{formData.salary_cadre}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Hierarchy Privilege</span>
                <span className="font-bold text-sky-700">Level {formData.rank_level} of 10</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isEmailValid}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl shadow-md text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading ? (
                <span>Registering Account...</span>
              ) : (
                <>
                  <span>Complete SLITA Registration</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Already have an institutional login?</span>
            <button
              onClick={() => setAuthMode('login')}
              className="font-bold text-sky-600 hover:text-sky-700 cursor-pointer"
            >
              Sign In Instead &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
