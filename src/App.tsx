/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { FocusflowProvider, useFocusflow } from './context/FocusflowContext';
import { AuthPage } from './auth/AuthPage';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { GoalsView } from './components/GoalsView';
import { ProjectsView } from './components/ProjectsView';
import { PlannerView } from './components/PlannerView';
import { ProgressView } from './components/ProgressView';

function FocusflowScreens({ onSignOut }: { onSignOut: () => void }) {
  const { activePage, updateProfile } = useFocusflow();
  const { user } = useAuth();

  useEffect(() => {
    if (user) updateProfile({ name: user.name, role: 'Personal workspace' });
  }, [user, updateProfile]);

  return (
    <Layout onSignOut={onSignOut}>
      {activePage === 'dashboard' && <DashboardView />}
      {activePage === 'goals' && <GoalsView />}
      {activePage === 'projects' && <ProjectsView />}
      {activePage === 'planner' && <PlannerView />}
      {activePage === 'progress' && <ProgressView />}
    </Layout>
  );
}

function AppShell() {
  const { user, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center text-on-surface-variant">
        Loading...
      </div>
    );
  }

  return (
    <FocusflowProvider>
      <div
        inert={user ? undefined : true}
        aria-hidden={user ? undefined : true}
      >
        <FocusflowScreens onSignOut={signOut} />
      </div>
      {!user && <AuthPage />}
    </FocusflowProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
