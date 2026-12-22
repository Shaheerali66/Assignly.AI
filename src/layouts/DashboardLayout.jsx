import { useState } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TeamChatFloating from '../components/layout/TeamChatFloating';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { ROLES, ROLE_LABELS } from '../types/constants';
import './DashboardLayout.css';

function getPageMeta(pathname) {
  if (pathname.includes('/manager/dashboard')) return { section: 'Manager', title: 'Dashboard' };
  if (pathname.includes('/manager/tasks/new')) return { section: 'Projects & Tasks', title: 'Create Task' };
  if (pathname.includes('/manager/tasks/')) return { section: 'Projects & Tasks', title: 'Task Detail' };
  if (pathname.includes('/manager/tasks')) return { section: 'Manager', title: 'Projects & Tasks' };
  if (pathname.includes('/manager/recommendations') || pathname.includes('/manager/ai-recommendations') || pathname.includes('/manager/reassign')) {
    return { section: 'Manager', title: 'AI Recommendations' };
  }
  if (pathname.includes('/manager/ai-assignment')) return { section: 'Projects & Tasks', title: 'AI Assignment' };
  if (pathname.includes('/manager/team-assignment')) return { section: 'Manager', title: 'Team Assignment' };
  if (pathname.includes('/manager/employees') || pathname.includes('/manager/teams')) return { section: 'Manager', title: 'Employees & Skills' };
  if (pathname.includes('/manager/risks') || pathname.includes('/manager/risk-center')) return { section: 'Manager', title: 'Risk & Reassignment' };
  if (pathname.includes('/manager/skills')) return { section: 'Manager', title: 'Skills Intelligence' };
  if (pathname.includes('/manager/analytics')) return { section: 'Manager', title: 'Analytics & Evaluation' };
  if (pathname.includes('/manager/workload')) return { section: 'Manager', title: 'Workload Overview' };
  if (pathname.includes('/team-lead/dashboard')) return { section: 'Team Lead', title: 'Dashboard' };
  if (pathname.includes('/team-lead/my-team')) return { section: 'Team Lead', title: 'My Team' };
  if (pathname.includes('/team-lead/team-tasks')) return { section: 'Team Lead', title: 'Team Tasks' };
  if (pathname.includes('/team-lead/projects')) return { section: 'Team Lead', title: 'Projects' };
  if (pathname.includes('/team-lead/ai-insights')) return { section: 'Team Lead', title: 'AI Insights' };
  if (pathname.includes('/team-lead/performance')) return { section: 'Team Lead', title: 'Performance' };
  if (pathname.includes('/employee/dashboard')) return { section: 'Employee', title: 'My Dashboard' };
  if (pathname.includes('/employee/tasks/')) return { section: 'My Tasks', title: 'Task Detail' };
  if (pathname.includes('/employee/tasks')) return { section: 'Employee', title: 'My Tasks' };
  if (pathname.includes('/employee/profile')) return { section: 'Employee', title: 'My Profile & Skills' };
  if (pathname.includes('/admin/dashboard')) return { section: 'Admin', title: 'Admin Overview' };
  if (pathname.includes('/admin/users')) return { section: 'Admin', title: 'Users & Roles' };
  if (pathname.includes('/admin/teams')) return { section: 'Admin', title: 'Teams & Departments' };
  if (pathname.includes('/admin/skills')) return { section: 'Admin', title: 'Skill Categories' };
  if (pathname.includes('/admin/calendars')) return { section: 'Admin', title: 'Working Calendars' };
  if (pathname.includes('/tasks/')) return { section: 'Tasks', title: 'Task Detail' };
  if (pathname.includes('/notifications')) return { section: 'Workspace', title: 'Notifications' };
  if (pathname.includes('/settings')) return { section: 'Workspace', title: 'Settings' };
  if (pathname.includes('/profile')) return { section: 'Workspace', title: 'Profile' };
  return { section: 'Assignly', title: 'Workspace' };
}

export default function DashboardLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const { getUnreadNotificationCount, searchAll } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const unreadCount = getUnreadNotificationCount(user?.role);
  const searchResults = searchQuery.trim().length >= 2 ? searchAll(searchQuery.trim()) : null;
  const pageMeta = getPageMeta(location.pathname);

  const notificationsPath =
    user?.role === ROLES.MANAGER ? '/manager/notifications'
    : user?.role === ROLES.TEAM_LEAD ? '/team-lead/notifications'
    : user?.role === ROLES.ADMIN ? '/admin/notifications'
    : '/employee/notifications';

  const handleSearchSelect = (type, id) => {
    setSearchQuery('');
    setSearchOpen(false);
    if (type === 'task') {
      navigate(`/tasks/${id}`);
    } else if (type === 'employee') {
      navigate(user?.role === ROLES.MANAGER ? `/manager/employees/${id}` : '/team-lead/my-team');
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      {mobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-topbar-left">
            <button
              type="button"
              className="topbar-menu-btn icon-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-section">{pageMeta.section || ROLE_LABELS[user?.role]}</span>
              <span className="topbar-sep">/</span>
              <span className="topbar-title">{pageMeta.title}</span>
            </div>
          </div>

          <div className="dashboard-topbar-right">
            <div className="topbar-search-wrap">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--text-muted)' }}>search</span>
              <input
                type="text"
                placeholder="Search tasks, people..."
                className="topbar-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              />
              {searchOpen && searchResults && (
                <div className="search-results-dropdown">
                  {searchResults.tasks.length > 0 && (
                    <div className="search-results-group">
                      <div className="search-results-label">Tasks</div>
                      {searchResults.tasks.slice(0, 4).map(t => (
                        <button
                          type="button"
                          key={t.id}
                          className="search-result-item"
                          onMouseDown={() => handleSearchSelect('task', t.id)}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--text-muted)' }}>assignment</span>
                          <span className="truncate" style={{ flex: 1, textAlign: 'left' }}>{t.title}</span>
                          <span className="search-result-meta">{t.status}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.employees.length > 0 && (
                    <div className="search-results-group">
                      <div className="search-results-label">Employees</div>
                      {searchResults.employees.slice(0, 4).map(e => (
                        <button
                          type="button"
                          key={e.id}
                          className="search-result-item"
                          onMouseDown={() => handleSearchSelect('employee', e.id)}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--text-muted)' }}>person</span>
                          <span className="truncate" style={{ flex: 1, textAlign: 'left' }}>{e.name}</span>
                          <span className="search-result-meta">{e.workload}% load</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults.tasks.length === 0 && searchResults.employees.length === 0 && (
                    <div className="search-results-empty">No matching results found.</div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="topbar-bell-btn icon-btn"
              onClick={() => navigate(notificationsPath)}
              aria-label="Notifications"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>notifications</span>
              {unreadCount > 0 && <span className="topbar-bell-badge">{unreadCount}</span>}
            </button>

            {user?.role === ROLES.MANAGER && (
              <Link to="/manager/tasks/new" className="btn btn-primary btn-sm topbar-new-task-btn">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
                <span>New Task</span>
              </Link>
            )}
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>

      <TeamChatFloating />
    </div>
  );
}
