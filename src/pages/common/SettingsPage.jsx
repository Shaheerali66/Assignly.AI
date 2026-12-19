import '../manager/ManagerDashboard.css';

export default function SettingsPage() {
  return (
    <div className="manager-dashboard">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28 }}>System Settings</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Configure notification preferences, AI scoring weights, and display options.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 600, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <h2 className="text-headline-md" style={{ fontSize: 18 }}>AI Intelligence Settings</h2>

        <div className="input-group">
          <label className="input-label">Skill Match Weight (Default: 40%)</label>
          <input type="range" min="10" max="60" defaultValue="40" className="progress-slider" />
        </div>

        <div className="input-group">
          <label className="input-label">Availability Weight (Default: 20%)</label>
          <input type="range" min="10" max="40" defaultValue="20" className="progress-slider" />
        </div>

        <div className="input-group">
          <label className="input-label">Workload Balance Weight (Default: 15%)</label>
          <input type="range" min="5" max="30" defaultValue="15" className="progress-slider" />
        </div>

        <button className="btn btn-primary" style={{ marginTop: 12 }}>Save Settings</button>
      </div>
    </div>
  );
}
