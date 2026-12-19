import { useApp } from '../../context/AppContext';
import './ManagerDashboard.css';

export default function AnalyticsPage() {
  const { tasks, employees } = useApp();

  return (
    <div className="manager-dashboard">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28 }}>Workforce Analytics</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Historical task velocity, completion trends, and AI assignment accuracy.
          </p>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-card card">
          <span className="text-caption">AI Assignment Accuracy</span>
          <div className="text-display-lg" style={{ fontSize: 32, color: 'var(--primary)' }}>94%</div>
          <span className="text-caption" style={{ color: 'var(--success)' }}>+3% from last month</span>
        </div>

        <div className="metric-card card">
          <span className="text-caption">Average Delivery Velocity</span>
          <div className="text-display-lg" style={{ fontSize: 32, color: 'var(--tertiary)' }}>4.2 days</div>
          <span className="text-caption" style={{ color: 'var(--success)' }}>18% faster than manual</span>
        </div>

        <div className="metric-card card">
          <span className="text-caption">Workload Variance</span>
          <div className="text-display-lg" style={{ fontSize: 32, color: 'var(--secondary)' }}>±8%</div>
          <span className="text-caption" style={{ color: 'var(--success)' }}>Highly balanced</span>
        </div>

        <div className="metric-card card">
          <span className="text-caption">On-Time Completion Rate</span>
          <div className="text-display-lg" style={{ fontSize: 32, color: 'var(--success)' }}>91%</div>
          <span className="text-caption" style={{ color: 'var(--success)' }}>Above target</span>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="text-headline-md" style={{ fontSize: 18, marginBottom: 16 }}>Sprint Completion Velocity</h3>
          <div style={{ height: 180, display: 'flex', alignItems: 'flex-end', gap: 16, paddingBottom: 16, borderBottom: '1px solid var(--outline-variant)' }}>
            {[
              { sprint: 'Sprint 1', value: 75 },
              { sprint: 'Sprint 2', value: 82 },
              { sprint: 'Sprint 3', value: 68 },
              { sprint: 'Sprint 4', value: 90 },
              { sprint: 'Sprint 5', value: 88 },
              { sprint: 'Sprint 6', value: 94 },
            ].map(s => (
              <div key={s.sprint} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <div className="progress-bar-fill" style={{ width: '100%', height: `${s.value}%`, borderRadius: '4px 4px 0 0', background: 'var(--primary)' }} />
                <span className="text-caption">{s.sprint}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-ai">
          <h3 className="text-headline-md" style={{ fontSize: 18, marginBottom: 16 }}>AI Recommendation Feedback</h3>
          <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>
            92% of AI top recommendations were accepted without modification by department managers this quarter.
          </p>
        </div>
      </div>
    </div>
  );
}
