import { useAuth } from '../../context/AuthContext';
import '../manager/ManagerDashboard.css';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="manager-dashboard">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28 }}>User Profile</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Manage your personal information, role details, and preferences.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 600 }}>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', marginBottom: 24 }}>
          {user?.avatar ? (
            <img src={user.avatar} alt={user.name} style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--primary-container)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 700 }}>
              {user?.name?.charAt(0)}
            </div>
          )}
          <div>
            <h2 className="text-headline-md">{user?.name}</h2>
            <div className="text-body-md" style={{ color: 'var(--on-surface-variant)' }}>{user?.title}</div>
            <span className="badge badge-primary" style={{ marginTop: 6 }}>{user?.role?.toUpperCase()}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="input-group">
            <label className="input-label">Full Name</label>
            <input type="text" className="input-field" defaultValue={user?.name} readOnly />
          </div>
          <div className="input-group">
            <label className="input-label">Email Address</label>
            <input type="email" className="input-field" defaultValue={user?.email} readOnly />
          </div>
          <div className="input-group">
            <label className="input-label">Department</label>
            <input type="text" className="input-field" defaultValue={user?.department || 'Engineering'} readOnly />
          </div>
        </div>
      </div>
    </div>
  );
}
