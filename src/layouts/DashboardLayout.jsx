import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TeamChatFloating from '../components/layout/TeamChatFloating';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import './DashboardLayout.css';

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const { getUnreadNotificationCount, searchAll } = useApp();
  const navigate = useNavigate();

  const unreadCount = getUnreadNotificationCount(user?.role);
  const searchResults = searchQuery.length >= 2 ? searchAll(searchQuery) : null;

  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleSearchSelect = (type, id) => {
    setSearchQuery('');
    setSearchOpen(false);
    const basePath = user?.role === 'manager' ? '/manager' : user?.role === 'teamLead' ? '/team-lead' : '/employee';
    if (type === 'task') navigate(`${basePath}/tasks/${id}`);
    else if (type === 'employee') navigate(`/manager/employees/${id}`);
  };

  const getNotificationsPath = () => {
    switch (user?.role) {
      case 'manager': return '/manager/notifications';
      case 'teamLead': return '/team-lead/notifications';
      default: return '/employee/notifications';
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />

      {mobileMenuOpen && <div className="mobile-overlay" onClick={() => setMobileMenuOpen(false)} />}

      <div className={`dashboard-main ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <header className="dashboard-header">
          <div className="dashboard-header-left">
            <button className="dashboard-header-toggle" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
              <span className="material-symbols-outlined">menu_open</span>
            </button>
            <div className="dashboard-search-container">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--on-surface-variant)' }}>search</span>
              <input
                type="text"
                placeholder="Search workflows..."
                className="dashboard-search-input"
                value={searchQuery}
                onChange={handleSearch}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 200)}
              />
              {searchOpen && searchResults && (
                <div className="search-results-dropdown">
                  {searchResults.tasks.length > 0 && (
                    <div className="search-results-group">
                      <div className="search-results-label">Tasks</div>
                      {searchResults.tasks.slice(0, 5).map(t => (
                        <div key={t.id} className="search-result-item" onMouseDown={() => handleSearchSelect('task', t.id)}>
                          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>assignment</span>
                          <span>{t.title}</span>
                          <span className="search-result-meta">{t.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {searchResults.employees.length > 0 && (
                    <div className="search-results-group">
                      <div className="search-results-label">Employees</div>
                      {searchResults.employees.slice(0, 5).map(e => (
                        <div key={e.id} className="search-result-item" onMouseDown={() => handleSearchSelect('employee', e.id)}>
                          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>person</span>
                          <span>{e.name}</span>
                          <span className="search-result-meta">{e.title}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {(!searchResults.tasks.length && !searchResults.employees.length) && (
                    <div className="search-results-empty">No results found</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="dashboard-header-right">
            <div className="ai-active-badge">
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>bolt</span>
              <span className="text-label-md" style={{ fontWeight: 700 }}>AI ACTIVE</span>
            </div>
            <button className="dashboard-header-icon" onClick={() => navigate(getNotificationsPath())} style={{ position: 'relative' }}>
              <span className="material-symbols-outlined">notifications</span>
              {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
            </button>
            <button className="dashboard-header-icon">
              <span className="material-symbols-outlined">help_outline</span>
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>

      {/* Floating Team Group Chat Widget */}
      <TeamChatFloating />
    </div>
  );
}
