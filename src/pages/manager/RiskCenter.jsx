import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { calculateRiskLevel, getRiskExplanation } from '../../utils/aiEngine';
import './ManagerDashboard.css';

export default function RiskCenter() {
  const { tasks, employees } = useApp();

  const atRiskTasks = tasks.filter(t => calculateRiskLevel(t) !== 'Low');

  return (
    <div className="manager-dashboard">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28 }}>Risk Center & Smart Reassignment</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Monitor tasks with low progress, approaching deadlines, or employee overload.
          </p>
        </div>
      </div>

      <div className="alerts-list">
        {atRiskTasks.map(t => {
          const assignee = employees.find(e => e.id === t.assignedTo);
          const risk = calculateRiskLevel(t);

          return (
            <div key={t.id} className="card" style={{ borderLeft: `4px solid ${risk === 'High' ? 'var(--error)' : 'var(--warning)'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3 className="text-headline-md" style={{ fontSize: 18 }}>{t.title}</h3>
                  <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
                    {getRiskExplanation(t)}
                  </p>
                </div>
                <span className={`badge badge-${risk.toLowerCase()}`}>{risk} Risk</span>
              </div>

              <div style={{ display: 'flex', gap: 24, marginTop: 16, alignItems: 'center' }}>
                <div>
                  <span className="text-caption">Assignee:</span>
                  <div className="user-pill" style={{ marginTop: 2 }}>
                    {assignee ? (
                      <>
                        <img src={assignee.avatar} alt={assignee.name} className="user-avatar-sm" />
                        <span className="text-body-sm">{assignee.name}</span>
                      </>
                    ) : <span className="text-caption">Unassigned</span>}
                  </div>
                </div>

                <div>
                  <span className="text-caption">Progress:</span>
                  <div className="text-body-sm" style={{ fontWeight: 600 }}>{t.progress}%</div>
                </div>

                <div>
                  <span className="text-caption">Deadline:</span>
                  <div className="text-body-sm" style={{ fontWeight: 600 }}>{t.deadline || 'N/A'}</div>
                </div>

                <Link to="/manager/ai-recommendations" className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }}>
                  Smart Reassign →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
