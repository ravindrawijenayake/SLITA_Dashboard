import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Login } from './views/Login';
import { Register } from './views/Register';
import { ExecutiveDashboard } from './views/ExecutiveDashboard';
import { TaskPerformance } from './views/TaskPerformance';
import { ReportCenter } from './views/ReportCenter';
import { OrganizationManager } from './views/OrganizationManager';
import { UserManagement } from './views/UserManagement';
import { ProjectPortfolio } from './views/ProjectPortfolio';
import { AuditLogs } from './views/AuditLogs';
import { KpiDashboard } from './views/KpiDashboard';
import { TrainingCenter } from './views/TrainingCenter';
import { DatabaseStudio } from './views/DatabaseStudio';

function MainLayout() {
  const [currentView, setCurrentView] = useState('cockpit');
  const { currentUser, loading, authMode } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-white p-1 flex items-center justify-center mx-auto shadow-xl shadow-sky-500/20 animate-pulse">
            <img
              src="/slita-logo.png"
              alt="SLITA"
              className="w-full h-full object-contain"
            />
          </div>
          <h2 className="text-base font-bold tracking-tight">SLITA Information System</h2>
          <p className="text-xs text-slate-400">Loading institutional security context...</p>
        </div>
      </div>
    );
  }

  if (authMode === 'login' || (!currentUser && authMode !== 'register')) {
    return <Login />;
  }

  if (authMode === 'register') {
    return <Register />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 antialiased">
      <Navbar />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar currentView={currentView} setCurrentView={setCurrentView} />

        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-full">
          {currentView === 'cockpit' && (
            <ExecutiveDashboard
              onNavigateToProjects={() => setCurrentView('projects')}
              onNavigateToOrg={() => setCurrentView('org')}
              onNavigateToIam={() => setCurrentView('iam')}
              onNavigateToTasks={() => setCurrentView('tasks')}
              onNavigateToReports={() => setCurrentView('reports')}
              onNavigateToKpis={() => setCurrentView('kpis')}
              onNavigateToTraining={() => setCurrentView('training')}
            />
          )}

          {currentView === 'kpis' && <KpiDashboard />}

          {currentView === 'training' && <TrainingCenter />}

          {currentView === 'tasks' && <TaskPerformance />}

          {currentView === 'reports' && <ReportCenter />}

          {currentView === 'admin_hub' && <UserManagement initialTab="staff" />}

          {currentView === 'org' && <OrganizationManager />}

          {currentView === 'iam' && <UserManagement />}

          {currentView === 'projects' && <ProjectPortfolio />}

          {currentView === 'audit' && <AuditLogs />}

          {currentView === 'database' && <DatabaseStudio />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
