import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { USER_EMPLOYEE_MAP } from '../../types/constants';
import { EmptyState } from '../../components/ui/FlatUI';

export default function NotificationsPage() {
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id];

  const userNotifications = notifications.filter(n => {
    if (n.forEmployee) return n.forEmployee === currentEmpId;
    if (!n.forRole || n.forRole === user?.role) return true;
    return false;
  });

  const getTone = (type) => {
    if (type === 'high_risk') return { icon: 'warning', color: 'var(--danger)' };
    if (type === 'task_completed') return { icon: 'check_circle', color: 'var(--success)' };
    if (type === 'deadline_reminder' || type === 'task_revision') return { icon: 'schedule', color: 'var(--warning)' };
    return { icon: 'notifications', color: 'var(--primary)' };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-header-subtitle">Task assignments, risk alerts, and status updates.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={markAllNotificationsRead}>
          Mark All as Read
        </button>
      </div>

      {userNotifications.length === 0 ? (
        <EmptyState
          icon="notifications_off"
          title="No notifications"
          description="You are all caught up."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {userNotifications.map(n => {
            const tone = getTone(n.type);
            return (
              <div
                key={n.id}
                className="card"
                onClick={() => markNotificationRead(n.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  cursor: 'pointer',
                  background: n.read ? 'var(--bg-surface)' : 'var(--primary-soft)',
                  borderLeft: n.read ? '1px solid var(--border-default)' : '3px solid var(--primary)',
                }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 22, color: tone.color }}>
                  {tone.icon}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: n.read ? 500 : 600, color: 'var(--text-primary)' }}>
                    {n.title}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{n.message}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
                {!n.read && <span className="badge badge-primary">New</span>}
                {n.link && (
                  <Link to={n.link} className="btn btn-secondary btn-sm" onClick={e => e.stopPropagation()}>
                    View
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
