import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { USER_EMPLOYEE_MAP } from '../../types/constants';
import '../manager/ManagerDashboard.css';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id];

  const userNotifications = notifications.filter(n => {
    // If specific employee target, match employee ID
    if (n.forEmployee) return n.forEmployee === currentEmpId;
    // Otherwise match role or global
    if (!n.forRole || n.forRole === user?.role) return true;
    return false;
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'task_assigned': return { icon: 'assignment_ind', color: 'var(--primary)' };
      case 'task_started': return { icon: 'play_circle', color: 'var(--primary)' };
      case 'task_submitted': return { icon: 'rate_review', color: 'var(--tertiary)' };
      case 'task_completed': return { icon: 'check_circle', color: 'var(--success)' };
      case 'task_revision': return { icon: 'edit_note', color: 'var(--warning)' };
      case 'team_assigned': return { icon: 'groups', color: 'var(--primary)' };
      case 'team_lead_assigned': return { icon: 'star', color: 'var(--tertiary)' };
      case 'high_risk': return { icon: 'warning', color: 'var(--error)' };
      case 'deadline_reminder': return { icon: 'event', color: 'var(--warning)' };
      default: return { icon: 'notifications', color: 'var(--primary)' };
    }
  };

  return (
    <div className="manager-dashboard">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28 }}>Notifications</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            System notifications, task assignments, status changes, and AI alerts.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={markAllNotificationsRead}>
          Mark All as Read
        </button>
      </div>

      <div className="alerts-list">
        {userNotifications.map(n => {
          const { icon, color } = getNotificationIcon(n.type);
          return (
            <div
              key={n.id}
              className="card"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                padding: 16,
                background: n.read ? 'var(--surface-container-lowest)' : 'rgba(0,90,195,0.04)',
                borderLeft: n.read ? '1px solid var(--outline-variant)' : '4px solid var(--primary)',
                cursor: 'pointer',
              }}
              onClick={() => markNotificationRead(n.id)}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 24, color }}>
                {icon}
              </span>

              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: n.read ? 500 : 700, fontSize: 15, color: 'var(--on-surface)' }}>{n.title}</div>
                <div className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 2 }}>{n.message}</div>
                <div className="text-caption" style={{ color: 'var(--outline)', marginTop: 4 }}>
                  {new Date(n.createdAt).toLocaleDateString()} {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              {!n.read && <span className="badge badge-primary">New</span>}
              {n.link && (
                <Link to={n.link} className="btn btn-ghost btn-sm" onClick={e => e.stopPropagation()}>
                  View →
                </Link>
              )}
            </div>
          );
        })}

        {userNotifications.length === 0 && (
          <div style={{ textAlign: 'center', padding: 48, color: 'var(--on-surface-variant)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--outline)' }}>notifications_off</span>
            <p className="text-body-sm" style={{ marginTop: 8 }}>No notifications found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
