import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quickProfiles, setQuickProfiles] = useState([]);
  const [authMode, setAuthMode] = useState('app'); // 'app', 'login', 'register'

  useEffect(() => {
    fetchQuickProfiles();
    loadSession();
  }, []);

  async function fetchQuickProfiles() {
    try {
      const res = await api.get('/auth/quick-profiles');
      setQuickProfiles(res.data);
    } catch (err) {
      console.error('Failed to load quick profiles:', err);
    }
  }

  async function loadSession() {
    try {
      const token = localStorage.getItem('slita_token');
      const devUserId = localStorage.getItem('slita_dev_user_id');

      if (token) {
        const res = await api.get('/auth/me');
        setCurrentUser(res.data);
        setAuthMode('app');
      } else if (devUserId) {
        await switchProfile(devUserId);
        setAuthMode('app');
      } else {
        // Default to Director General (Super Admin) for prototype out-of-the-box convenience
        await switchProfile('usr-dg');
        setAuthMode('app');
      }
    } catch (err) {
      console.warn('Session check failed, reverting to default DG profile:', err);
      await switchProfile('usr-dg');
      setAuthMode('app');
    } finally {
      setLoading(false);
    }
  }

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('slita_token', res.data.token);
    localStorage.removeItem('slita_dev_user_id');
    setCurrentUser(res.data.user);
    setAuthMode('app');
    return res.data;
  }

  async function register(userData) {
    const res = await api.post('/auth/register', userData);
    localStorage.setItem('slita_token', res.data.token);
    localStorage.removeItem('slita_dev_user_id');
    setCurrentUser(res.data.user);
    setAuthMode('app');
    fetchQuickProfiles(); // refresh list
    return res.data;
  }

  async function logout() {
    localStorage.removeItem('slita_token');
    localStorage.removeItem('slita_dev_user_id');
    setCurrentUser(null);
    setAuthMode('login');
  }

  async function switchProfile(userId) {
    try {
      localStorage.setItem('slita_dev_user_id', userId);
      localStorage.removeItem('slita_token');
      const res = await api.get(`/users/${userId}`);
      setCurrentUser(res.data);
      setAuthMode('app');
    } catch (err) {
      console.error('Profile switch error:', err);
    }
  }

  // Super Admin authority: Strictly DG and Dedicated IT Officer
  const isSuperAdmin = currentUser?.role_name === 'SUPER_ADMIN';
  const isDG = currentUser?.email === 'dg@slita.ac.lk' || (currentUser?.rank_level === 9 && isSuperAdmin);
  const isITAdmin = currentUser?.email === 'engineer.it@slita.ac.lk' || currentUser?.designation?.includes('Engineer (IT)');
  
  // Executive Governance
  const isChairman = currentUser?.role_name === 'CHAIRMAN' || currentUser?.rank_level === 10;
  const isExecutiveDirector = currentUser?.role_name === 'EXECUTIVE_DIRECTOR' || currentUser?.rank_level >= 8;
  const isDeptHead = currentUser?.role_name === 'HEAD_OF_DEPT' || currentUser?.rank_level >= 7;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        quickProfiles,
        authMode,
        setAuthMode,
        login,
        register,
        logout,
        switchProfile,
        isSuperAdmin,
        isDG,
        isITAdmin,
        isChairman,
        isExecutiveDirector,
        isDeptHead
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
