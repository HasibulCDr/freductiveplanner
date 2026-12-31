/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FocusflowProvider, useFocusflow } from './context/FocusflowContext';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { GoalsView } from './components/GoalsView';
import { ProjectsView } from './components/ProjectsView';
import { PlannerView } from './components/PlannerView';
import { ProgressView } from './components/ProgressView';

function FocusflowScreens() {
  const { activePage } = useFocusflow();

  return (
    <Layout>
      {activePage === 'dashboard' && <DashboardView />}
      {activePage === 'goals' && <GoalsView />}
      {activePage === 'projects' && <ProjectsView />}
      {activePage === 'planner' && <PlannerView />}
      {activePage === 'progress' && <ProgressView />}
    </Layout>
  );
}

export default function App() {
  return (
    <FocusflowProvider>
      <FocusflowScreens />
    </FocusflowProvider>
  );
}
