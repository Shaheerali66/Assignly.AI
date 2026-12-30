import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

// Public & Auth
import LandingPage from '../pages/public/LandingPage';
import PublicSectionPage from '../pages/public/PublicSectionPage';
import LegalPage from '../pages/public/LegalPage';
import Login from '../pages/auth/Login';
import Signup from '../pages/auth/Signup';

// Manager pages
import ManagerDashboard from '../pages/manager/ManagerDashboard';
import TasksPage from '../pages/manager/TasksPage';
import CreateTask from '../pages/manager/CreateTask';
import AIRecommendations from '../pages/manager/AIRecommendations';
import AIAssignmentResult from '../pages/manager/AIAssignmentResult';
import TeamAssignmentPage from '../pages/manager/TeamAssignmentPage';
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

// Admin pages
import { AdminDashboard, AdminUsers, AdminTeams, AdminSkills, AdminCalendars } from '../pages/admin/AdminPages';

// Common pages
import TaskDetailPage from '../pages/common/TaskDetailPage';
import NotificationsPage from '../pages/common/NotificationsPage';
import ProfilePage from '../pages/common/ProfilePage';
import SettingsPage from '../pages/common/SettingsPage';
import AskAssiChat from '../components/AskAssiChat';

const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'features', element: <PublicSectionPage section="features" /> },
      { path: 'how-it-works', element: <PublicSectionPage section="how-it-works" /> },
      { path: 'comparison', element: <PublicSectionPage section="comparison" /> },
      { path: 'pricing', element: <PublicSectionPage section="pricing" /> },
      { path: 'team', element: <LandingPage /> },
      { path: 'faq', element: <LandingPage /> },
      { path: 'about', element: <LandingPage /> },
      { path: 'contact', element: <LandingPage /> },
      { path: 'privacy-policy', element: <LegalPage type="privacy" /> },
      { path: 'terms', element: <LegalPage type="terms" /> },
      { path: 'cookie-policy', element: <LegalPage type="cookies" /> },
      { path: 'refund-policy', element: <LegalPage type="refund" /> },
      { path: 'security', element: <LegalPage type="security" /> },
    ],
  },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Signup /> },
  { path: '/signup', element: <Signup /> },
  {
    path: '/tasks/:id',
    element: (
      <ProtectedRoute allowedRoles={['manager', 'teamLead', 'employee', 'admin']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [{ index: true, element: <TaskDetailPage /> }],
  },
  {
    path: '/manager',
    element: (
      <ProtectedRoute allowedRoles={['manager']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <ManagerDashboard /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'tasks/new', element: <CreateTask /> },
      { path: 'tasks/:id', element: <TaskDetailPage /> },
      { path: 'recommendations/:taskId', element: <AIRecommendations /> },
      { path: 'ai-recommendations', element: <AIRecommendations /> },
      { path: 'ai-assignment/:taskId', element: <AIAssignmentResult /> },
      { path: 'team-assignment', element: <TeamAssignmentPage /> },
      { path: 'team-assignment/:taskId', element: <TeamAssignmentPage /> },
      { path: 'employees', element: <EmployeesList /> },
      { path: 'employees/:id', element: <EmployeesList /> },
      { path: 'teams', element: <EmployeesList /> },
      { path: 'workload', element: <ManagerDashboard /> },
      { path: 'risks', element: <RiskCenter /> },
      { path: 'risk-center', element: <RiskCenter /> },
      { path: 'reassign/:taskId', element: <AIRecommendations /> },
      { path: 'skills', element: <SkillsIntelligence /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'ask-assi', element: <AskAssiChat /> },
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
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <TeamLeadDashboard /> },
      { path: 'my-team', element: <MyTeam /> },
      { path: 'team-tasks', element: <TeamTasks /> },
      { path: 'projects', element: <TeamProjects /> },
      { path: 'ai-insights', element: <TeamAIInsights /> },
      { path: 'workload', element: <TeamLeadDashboard /> },
      { path: 'performance', element: <AnalyticsPage /> },
      { path: 'ask-assi', element: <AskAssiChat /> },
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
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <EmployeeDashboard /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'tasks/:id', element: <TaskDetailPage /> },
      { path: 'calendar', element: <EmployeeDashboard /> },
      { path: 'ai-insights', element: <AIRecommendations /> },
      { path: 'performance', element: <EmployeeDashboard /> },
      { path: 'skills', element: <SkillsIntelligence /> },
      { path: 'ask-assi', element: <AskAssiChat /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboard /> },
      { path: 'users', element: <AdminUsers /> },
      { path: 'teams', element: <AdminTeams /> },
      { path: 'skills', element: <AdminSkills /> },
      { path: 'calendars', element: <AdminCalendars /> },
      { path: 'ask-assi', element: <AskAssiChat /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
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