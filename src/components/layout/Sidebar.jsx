import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { LOGO_URL, ROLES } from '../../types/constants';
import './Sidebar.css';

const managerNav = [
  { icon: 'dashboard', label: 'Dashboard', path: '/manager/dashboard' },
  { icon: 'assignment', label: 'Tasks', path: '/manager/tasks' },
  { icon: 'groups', label: 'Employees', path: '/manager/employees' },
  { icon: 'group_work', label: 'Teams', path: '/manager/teams' },
  { icon: 'auto_awesome', label: 'AI Insights', path: '/manager/ai-recommendations', isAI: true },
  { icon: 'query_stats', label: 'Workload', path: '/manager/workload' },
  { icon: 'warning', label: 'Risk Center', path: '/manager/risk-center' },
  { icon: 'psychology', label: 'Skills', path: '/manager/skills' },
  { icon: 'bar_chart', label: 'Analytics', path: '/manager/analytics' },
  { divider: true },
  { icon: 'notifications', label: 'Notifications', path: '/manager/notifications' },
  { icon: 'settings', label: 'Settings', path: '/manager/settings' },
];

const teamLeadNav = [
  { icon: 'dashboard', label: 'Dashboard', path: '/team-lead/dashboard' },
  { icon: 'groups', label: 'My Team', path: '/team-lead/my-team' },
  { icon: 'assignment', label: 'Team Tasks', path: '/team-lead/team-tasks' },
  { icon: 'folder', label: 'Projects', path: '/team-lead/projects' },
  { icon: 'auto_awesome', label: 'AI Insights', path: '/team-lead/ai-insights', isAI: true },
  { icon: 'query_stats', label: 'Workload', path: '/team-lead/workload' },
  { icon: 'trending_up', label: 'Performance', path: '/team-lead/performance' },
  { divider: true },
  { icon: 'notifications', label: 'Notifications', path: '/team-lead/notifications' },
  { icon: 'settings', label: 'Settings', path: '/team-lead/settings' },
];

const employeeNav = [
  { icon: 'dashboard', label: 'Dashboard', path: '/employee/dashboard' },
  { icon: 'assignment', label: 'My Tasks', path: '/employee/tasks' },
  { icon: 'calendar_month', label: 'Calendar', path: '/employee/calendar' },
  { icon: 'auto_awesome', label: 'AI Insights', path: '/employee/ai-insights', isAI: true },
  { icon: 'trending_up', label: 'Performance', path: '/employee/performance' },
  { icon: 'psychology', label: 'Skills', path: '/employee/skills' },
  { divider: true },
  { icon: 'notifications', label: 'Notifications', path: '/employee/notifications' },
  { icon: 'settings', label: 'Settings', path: '/employee/settings' },
];

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const getNavItems = () => {
    switch (user?.role) {
      case ROLES.MANAGER: return managerNav;
      case ROLES.TEAM_LEAD: return teamLeadNav;
      case ROLES.EMPLOYEE: return employeeNav;
      default: return [];
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <img src={LOGO_URL} alt="Logo" className="sidebar-logo" />
        {!collapsed && <span className="sidebar-brand">Assignly</span>}
      </div>

      <nav className="sidebar-nav">
        {getNavItems().map((item, i) => {
          if (item.divider) return <div key={i} className="sidebar-divider" />;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''} ${item.isAI ? 'ai-link' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              <span className="material-symbols-outlined sidebar-icon">{item.icon}</span>
              {!collapsed && <span className="sidebar-label">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user" onClick={() => navigate(user?.role === ROLES.MANAGER ? '/manager/profile' : user?.role === ROLES.TEAM_LEAD ? '/team-lead/profile' : '/employee/profile')}>
          {user?.avatar ? (
            <img src={user.avatar} alt={user.name} className="sidebar-avatar" />
          ) : (
            <div className="sidebar-avatar-placeholder">
              {user?.name?.charAt(0)}
            </div>
          )}
          {!collapsed && (
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name}</span>
              <span className="sidebar-user-role">{user?.title}</span>
            </div>
          )}
        </div>
        {!collapsed && (
          <button className="sidebar-logout" onClick={handleLogout} title="Logout">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
          </button>
        )}
      </div>
    </aside>
  );
}
