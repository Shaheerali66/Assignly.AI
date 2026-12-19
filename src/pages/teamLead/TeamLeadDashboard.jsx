import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { calculateRiskLevel, formatDuration } from '../../utils/aiEngine';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import '../manager/ManagerDashboard.css';

export default function TeamLeadDashboard() {
  const { user } = useAuth();
  const { tasks, employees, teams, approveTask, requestRevision } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5'; // Default to e5 (Zara Malik)
  const myTeam = teams.find(t => t.lead === currentEmpId) || teams[0] || { name: 'Frontend Team', members: ['e1', 'e2', 'e3', 'e5'] };
  
  const teamEmployees = employees.filter(e => myTeam.members?.includes(e.id));
  const teamTasks = tasks.filter(t => 
    myTeam.members?.includes(t.assignedTo) ||
    t.teamLeadId === currentEmpId ||
    (t.teamMembers && t.teamMembers.some(m => myTeam.members?.includes(m.employeeId)))
  );

  const activeTasks = teamTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS || t.status === TASK_STATUS.ASSIGNED);
  const reviewTasks = teamTasks.filter(t => t.status === TASK_STATUS.UNDER_REVIEW);
  const atRiskTasks = teamTasks.filter(t => calculateRiskLevel(t) === 'High');

  return (
    <div className="manager-dashboard">
      {/* Header Banner */}
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28, lineHeight: '36px' }}>
            Team Lead Dashboard — {myTeam.name} 👋
          </h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Monitor team workload, active tasks, time tracking, and review submitted work.
          </p>
        </div>
        <div className="dashboard-banner-actions">
          <Link to="/team-lead/team-tasks" className="btn btn-primary">
            Team Tasks ({teamTasks.length})
          </Link>
          <Link to="/team-lead/ai-insights" className="btn btn-ai">
            AI Insights
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="metrics-grid">
        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Team Members</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>groups</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{teamEmployees.length}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--success)' }}>All active</span>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Active Tasks</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)' }}>assignment</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{activeTasks.length}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--primary)' }}>In progress across team</span>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Under Review</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--warning)' }}>rate_review</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{reviewTasks.length}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--warning)' }}>Pending review</span>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>At-Risk Tasks</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--error)' }}>warning</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32, color: atRiskTasks.length > 0 ? 'var(--error)' : 'var(--on-surface)' }}>
            {atRiskTasks.length}
          </div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: atRiskTasks.length > 0 ? 'var(--error)' : 'var(--success)' }}>
              {atRiskTasks.length > 0 ? 'Needs attention' : 'On schedule'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="dashboard-content-grid">
        {/* Team Members List */}
        <div className="dashboard-col-left">
          <div className="dashboard-card card">
            <div className="dashboard-card-header">
              <h2 className="text-headline-md" style={{ fontSize: 18 }}>Team Members & Workload</h2>
              <Link to="/team-lead/my-team" className="text-body-sm" style={{ color: 'var(--primary)' }}>View All →</Link>
            </div>

            <div className="workload-list">
              {teamEmployees.map(emp => (
                <div key={emp.id} className="workload-item">
                  <div className="workload-user">
                    <img src={emp.avatar} alt={emp.name} className="user-avatar-md" />
                    <div>
                      <div className="text-body-sm" style={{ fontWeight: 600 }}>{emp.name}</div>
                      <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{emp.title}</div>
                    </div>
                  </div>
                  <div className="workload-bar-wrap">
                    <div className="workload-bar-label">
                      <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{emp.activeTasks} Active Tasks</span>
                      <span className="text-body-sm" style={{ fontWeight: 600 }}>{emp.workload}%</span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${emp.workload}%`,
                          background: emp.workload > 80 ? 'var(--error)' : emp.workload > 60 ? 'var(--warning)' : 'var(--primary)'
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Team Tasks & Review Panel */}
        <div className="dashboard-col-right">
          {/* Under Review Tasks Panel */}
          {reviewTasks.length > 0 && (
            <div className="dashboard-card card-ai" style={{ marginBottom: 24 }}>
              <div className="ai-card-badge">
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>rate_review</span>
                SUBMISSIONS PENDING REVIEW
              </div>
              <div className="alerts-list" style={{ marginTop: 12 }}>
                {reviewTasks.map(t => (
                  <div key={t.id} className="card" style={{ padding: 12 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{t.title}</div>
                    <div className="text-caption" style={{ color: 'var(--on-surface-variant)', marginTop: 2 }}>
                      Time Worked: {formatDuration(t.timeTracking?.totalWorkedMs || 0)}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => approveTask(t.id)}>
                        Approve
                      </button>
                      <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => requestRevision(t.id, 'Revision requested by Team Lead')}>
                        Request Revision
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="dashboard-card card">
            <div className="dashboard-card-header">
              <h2 className="text-headline-md" style={{ fontSize: 18 }}>Team Tasks</h2>
            </div>
            <div className="alerts-list">
              {teamTasks.slice(0, 6).map(t => (
                <div key={t.id} className="card" style={{ padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{t.title}</div>
                    <span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, alignItems: 'center' }}>
                    <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{t.status}</span>
                    <span className="text-caption" style={{ fontWeight: 600 }}>{t.progress}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
