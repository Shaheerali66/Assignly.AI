import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

// Public pages
import LandingPage from '../pages/public/LandingPage';
import Login from '../pages/auth/Login';
import Signup from '../pages/auth/Signup';

// Manager pages
import ManagerDashboard from '../pages/manager/ManagerDashboard';
import TasksPage from '../pages/manager/TasksPage';
import CreateTask from '../pages/manager/CreateTask';
import AIRecommendations from '../pages/manager/AIRecommendations';
import AIAssignmentResult from '../pages/manager/AIAssignmentResult';
import EmployeesList from '../pages/manager/EmployeesList';
import RiskCenter from '../pages/manager/RiskCenter';
import SkillsIntelligence from '../pages/manager/SkillsIntelligence';
import AnalyticsPage from '../pages/manager/AnalyticsPage';

// Employee pages
import EmployeeDashboard from '../pages/employee/EmployeeDashboard';

// Team Lead pages
import TeamLeadDashboard from '../pages/teamLead/TeamLeadDashboard';
import MyTeam from '../pages/teamLead/MyTeam';
import TeamTasks from '../pages/teamLead/TeamTasks';
import TeamProjects from '../pages/teamLead/TeamProjects';
import TeamAIInsights from '../pages/teamLead/TeamAIInsights';

// Common pages
import NotificationsPage from '../pages/common/NotificationsPage';
import ProfilePage from '../pages/common/ProfilePage';
import SettingsPage from '../pages/common/SettingsPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'features', element: <LandingPage /> },
      { path: 'how-it-works', element: <LandingPage /> },
      { path: 'pricing', element: <LandingPage /> },
      { path: 'faq', element: <LandingPage /> },
      { path: 'about', element: <LandingPage /> },
      { path: 'contact', element: <LandingPage /> },
    ],
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/signup',
    element: <Signup />,
  },
  {
    path: '/manager',
    element: (
      <ProtectedRoute allowedRoles={['manager']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <ManagerDashboard /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'tasks/new', element: <CreateTask /> },
      { path: 'tasks/:id', element: <TasksPage /> },
      { path: 'ai-recommendations', element: <AIRecommendations /> },
      { path: 'ai-assignment/:taskId', element: <AIAssignmentResult /> },
      { path: 'employees', element: <EmployeesList /> },
      { path: 'employees/:id', element: <EmployeesList /> },
      { path: 'teams', element: <EmployeesList /> },
      { path: 'workload', element: <ManagerDashboard /> },
      { path: 'risk-center', element: <RiskCenter /> },
      { path: 'reassign/:taskId', element: <AIRecommendations /> },
      { path: 'skills', element: <SkillsIntelligence /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '/team-lead',
    element: (
      <ProtectedRoute allowedRoles={['teamLead']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <TeamLeadDashboard /> },
      { path: 'my-team', element: <MyTeam /> },
      { path: 'team-tasks', element: <TeamTasks /> },
      { path: 'projects', element: <TeamProjects /> },
      { path: 'ai-insights', element: <TeamAIInsights /> },
      { path: 'workload', element: <TeamLeadDashboard /> },
      { path: 'performance', element: <AnalyticsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '/employee',
    element: (
      <ProtectedRoute allowedRoles={['employee']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <EmployeeDashboard /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'tasks/:id', element: <TasksPage /> },
      { path: 'calendar', element: <EmployeeDashboard /> },
      { path: 'ai-insights', element: <AIRecommendations /> },
      { path: 'performance', element: <EmployeeDashboard /> },
      { path: 'skills', element: <SkillsIntelligence /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

export default function AppRouter() {
  return <RouterProvider router={router} />;
}
