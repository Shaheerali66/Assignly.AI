import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { ROLES, ROLE_LABELS } from '../../types/constants';
import { BrandLogo, Avatar } from '../ui/FlatUI';
import './Sidebar.css';

const managerNav = [
  { icon: 'dashboard', label: 'Dashboard', path: '/manager/dashboard' },
  { icon: 'assignment', label: 'Projects & Tasks', path: '/manager/tasks', end: true },
  { icon: 'add_task', label: 'Create Task', path: '/manager/tasks/new' },
  { icon: 'auto_awesome', label: 'AI Recommendations', path: '/manager/ai-recommendations' },
  { icon: 'account_tree', label: 'Team Assignment', path: '/manager/team-assignment' },
  { icon: 'groups', label: 'Employees & Skills', path: '/manager/employees' },
  { icon: 'warning', label: 'Risk & Reassignment', path: '/manager/risks' },
  { icon: 'bar_chart', label: 'Analytics & Evaluation', path: '/manager/analytics' },
  { icon: 'smart_toy', label: 'Ask Assi', path: '/manager/ask-assi' },
];

const teamLeadNav = [
  { icon: 'dashboard', label: 'Dashboard', path: '/team-lead/dashboard' },
  { icon: 'groups', label: 'My Team', path: '/team-lead/my-team' },
  { icon: 'assignment', label: 'Team Tasks', path: '/team-lead/team-tasks' },
  { icon: 'folder', label: 'Projects', path: '/team-lead/projects' },
  { icon: 'auto_awesome', label: 'AI Insights', path: '/team-lead/ai-insights' },
  { icon: 'bar_chart', label: 'Performance', path: '/team-lead/performance' },
  { icon: 'smart_toy', label: 'Ask Assi', path: '/team-lead/ask-assi' },
];

const employeeNav = [
  { icon: 'dashboard', label: 'My Dashboard', path: '/employee/dashboard' },
  { icon: 'assignment', label: 'My Tasks', path: '/employee/tasks' },
  { icon: 'person', label: 'My Profile & Skills', path: '/employee/profile' },
  { icon: 'notifications', label: 'Notifications', path: '/employee/notifications', badge: 'notifications' },
  { icon: 'smart_toy', label: 'Ask Assi', path: '/employee/ask-assi' },

const adminNav = [
  { icon: 'dashboard', label: 'Admin Overview', path: '/admin/dashboard' },
  { icon: 'manage_accounts', label: 'Users & Roles', path: '/admin/users' },
  { icon: 'groups', label: 'Teams & Departments', path: '/admin/teams' },
  { icon: 'sell', label: 'Skill Categories', path: '/admin/skills' },
  { icon: 'calendar_month', label: 'Working Calendars', path: '/admin/calendars' },
  { icon: 'settings', label: 'System Settings', path: '/admin/settings' },
  { icon: 'smart_toy', label: 'Ask Assi', path: '/admin/ask-assi' },
];

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth();
  const { getUnreadNotificationCount, getCurrentEmployeeId } = useApp();
  const navigate = useNavigate();

  const employeeId = user?.employeeId || getCurrentEmployeeId(user?.id);
  const unreadCount = getUnreadNotificationCount(user?.role, employeeId);

  const getNavItems = () => {
    switch (user?.role) {
      case ROLES.MANAGER: return managerNav;
      case ROLES.TEAM_LEAD: return teamLeadNav;
      case ROLES.EMPLOYEE: return employeeNav;
      case ROLES.ADMIN: return adminNav;
      default: return [];
    }
  };

  const basePath =
    user?.role === ROLES.MANAGER ? '/manager'
      : user?.role === ROLES.TEAM_LEAD ? '/team-lead'
        : user?.role === ROLES.ADMIN ? '/admin'
          : '/employee';
      : user?.role === ROLES.TEAM_LEAD ? '/team-lead'
    : user?.role === ROLES.ADMIN ? '/admin'
      : '/employee';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  const roleBadgeClass =
    user?.role === ROLES.MANAGER ? 'badge-primary'
      : user?.role === ROLES.TEAM_LEAD ? 'badge-warning'
        : user?.role === ROLES.ADMIN ? 'badge-danger'
          : 'badge-success';
      : user?.role === ROLES.TEAM_LEAD ? 'badge-warning'
    : user?.role === ROLES.ADMIN ? 'badge-danger'
      : 'badge-success';

  return (
    <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="sidebar-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <BrandLogo size={28} />
          <button
            type="button"
            className="sidebar-close-btn icon-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <span className={`badge ${roleBadgeClass}`} style={{ alignSelf: 'flex-start', marginTop: 10 }}>
          {ROLE_LABELS[user?.role] || 'User'}
        </span>
      </div>

      <nav className="sidebar-nav" aria-label="Sidebar navigation">
        {getNavItems().map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            onClick={handleNavClick}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="material-symbols-outlined sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
            {item.badge === 'notifications' && unreadCount > 0 && (
              <span className="sidebar-count-pill">{unreadCount}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-footer-links">
          {user?.role !== ROLES.EMPLOYEE && (
            <NavLink
              to={`${basePath}/notifications`}
              onClick={handleNavClick}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="material-symbols-outlined sidebar-icon">notifications</span>
              <span className="sidebar-label">Notifications</span>
              {unreadCount > 0 && (
                <span className="sidebar-count-pill">{unreadCount}</span>
              )}
            </NavLink>
          )}
          {user?.role !== ROLES.ADMIN && (
            <NavLink
              to={`${basePath}/settings`}
              onClick={handleNavClick}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <span className="material-symbols-outlined sidebar-icon">settings</span>
              <span className="sidebar-label">Settings</span>
            </NavLink>
          )}
        </div>

        <div className="sidebar-user-row">
          <button
            type="button"
            className="sidebar-user-btn"
            onClick={() => {
              navigate(user?.role === ROLES.ADMIN ? '/admin/settings' : `${basePath}/profile`);
              handleNavClick();
            }}
          >
            <Avatar src={user?.avatar} name={user?.name} size="sm" />
            <div className="sidebar-user-info">
              <span className="sidebar-user-name truncate">{user?.name || 'Account'}</span>
              <span className="sidebar-user-role truncate">{user?.title || ROLE_LABELS[user?.role]}</span>
            </div>
          </button>
          <button
            type="button"
            className="icon-btn sidebar-logout-btn"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}