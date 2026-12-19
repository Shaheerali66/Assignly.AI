import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { calculateRiskLevel, getRiskExplanation } from '../../utils/aiEngine';
import './ManagerDashboard.css';

export default function ManagerDashboard() {
  const { user } = useAuth();
  const { tasks, employees, teams } = useApp();

  const totalTasks = tasks.length;
  const activeTasks = tasks.filter(t => t.status === 'In Progress' || t.status === 'Assigned').length;
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const atRiskTasks = tasks.filter(t => calculateRiskLevel(t) === 'High');

  const avgWorkload = Math.round(
    employees.reduce((acc, e) => acc + (e.workload || 0), 0) / (employees.length || 1)
  );

  const pendingRecommendations = tasks.filter(t => t.status === 'Recommended' || t.status === 'Analyzed');

  return (
    <div className="manager-dashboard">
      {/* Header Banner */}
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28, lineHeight: '36px' }}>
            Welcome back, {user?.name || 'Alex'} 👋
          </h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Here is your workforce intelligence summary for today.
          </p>
        </div>
        <div className="dashboard-banner-actions">
          <Link to="/manager/tasks/new" className="btn btn-primary">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            New Task
          </Link>
          <Link to="/manager/ai-recommendations" className="btn btn-ai">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>auto_awesome</span>
            AI Insights
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="metrics-grid">
        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Total Tasks</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>assignment</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{totalTasks}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--success)' }}>{activeTasks} Active</span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>• {completedTasks} Completed</span>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Team Workload</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)' }}>query_stats</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{avgWorkload}%</div>
          <div className="metric-card-footer">
            <div className="progress-bar" style={{ marginTop: 4 }}>
              <div className="progress-bar-fill ai" style={{ width: `${avgWorkload}%` }} />
            </div>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Active Employees</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--secondary)' }}>groups</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{employees.length}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>
              {employees.filter(e => e.workload <= 70).length} Available for Assignment
            </span>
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
              {atRiskTasks.length > 0 ? 'Requires attention' : 'All tasks on schedule'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Tasks & AI Insights */}
      <div className="dashboard-content-grid">
        {/* Left Column: Tasks Overview */}
        <div className="dashboard-col-left">
          {/* Priority Tasks Table */}
          <div className="dashboard-card card">
            <div className="dashboard-card-header">
              <h2 className="text-headline-md" style={{ fontSize: 18 }}>Active & Priority Tasks</h2>
              <Link to="/manager/tasks" className="text-body-sm" style={{ color: 'var(--primary)' }}>View All →</Link>
            </div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Task Name</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assignee</th>
                    <th>Progress</th>
                    <th>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.slice(0, 6).map(task => {
                    const assignee = employees.find(e => e.id === task.assignedTo);
                    const risk = calculateRiskLevel(task);
                    return (
                      <tr key={task.id}>
                        <td>
                          <Link to={`/manager/tasks/${task.id}`} style={{ fontWeight: 600, color: 'var(--on-surface)' }}>
                            {task.title}
                          </Link>
                        </td>
                        <td>
                          <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
                        </td>
                        <td>
                          <span className="text-caption">{task.status}</span>
                        </td>
                        <td>
                          {assignee ? (
                            <div className="user-pill">
                              <img src={assignee.avatar} alt={assignee.name} className="user-avatar-sm" />
                              <span className="text-body-sm">{assignee.name}</span>
                            </div>
                          ) : (
                            <span className="text-caption" style={{ color: 'var(--outline)' }}>Unassigned</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="progress-bar" style={{ width: 60 }}>
                              <div className="progress-bar-fill" style={{ width: `${task.progress}%` }} />
                            </div>
                            <span className="text-caption">{task.progress}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge badge-${risk.toLowerCase()}`}>{risk}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Team Workload Distribution */}
          <div className="dashboard-card card" style={{ marginTop: 24 }}>
            <div className="dashboard-card-header">
              <h2 className="text-headline-md" style={{ fontSize: 18 }}>Team Capacity & Workload</h2>
              <Link to="/manager/workload" className="text-body-sm" style={{ color: 'var(--primary)' }}>Workload Intelligence →</Link>
            </div>
            <div className="workload-list">
              {employees.slice(0, 5).map(emp => (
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
                        className={`progress-bar-fill ${emp.workload > 80 ? 'danger' : ''}`}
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

        {/* Right Column: AI Insights & Alerts */}
        <div className="dashboard-col-right">
          {/* AI Insights Card */}
          <div className="dashboard-card card-ai">
            <div className="ai-card-badge">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>auto_awesome</span>
              AI RECOMMENDATIONS PENDING
            </div>
            <h3 className="text-headline-md" style={{ fontSize: 18, marginTop: 12 }}>Build Analytics Dashboard</h3>
            <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
              Top recommendation: <strong>Ahmed Khan</strong> with <strong>91% match score</strong>.
            </p>
            <div className="ai-top-candidate" style={{ marginTop: 16 }}>
              <img src={employees[0]?.avatar} alt="Ahmed" className="user-avatar-lg" />
              <div>
                <div className="text-body-md" style={{ fontWeight: 600 }}>{employees[0]?.name}</div>
                <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Senior Frontend Engineer</div>
                <span className="badge badge-primary" style={{ marginTop: 4 }}>91% Confidence</span>
              </div>
            </div>
            <Link to="/manager/ai-recommendations" className="btn btn-ai" style={{ width: '100%', marginTop: 16 }}>
              Review Recommendation →
            </Link>
          </div>

          {/* At-Risk Alerts Panel */}
          <div className="dashboard-card card" style={{ marginTop: 24 }}>
            <div className="dashboard-card-header">
              <h2 className="text-headline-md" style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--error)' }}>warning</span>
                Risk Center
              </h2>
              <span className="badge badge-high">{atRiskTasks.length} High Risk</span>
            </div>
            <div className="alerts-list">
              {atRiskTasks.length > 0 ? (
                atRiskTasks.map(t => (
                  <div key={t.id} className="alert-item">
                    <div className="alert-title text-body-sm" style={{ fontWeight: 600 }}>{t.title}</div>
                    <div className="text-caption" style={{ color: 'var(--error)', marginTop: 2 }}>
                      {getRiskExplanation(t)}
                    </div>
                    <Link to={`/manager/reassign/${t.id}`} className="text-caption" style={{ color: 'var(--primary)', marginTop: 6, display: 'inline-block' }}>
                      Reassign Task →
                    </Link>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: 24, color: 'var(--on-surface-variant)' }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 32, color: 'var(--success)' }}>check_circle</span>
                  <p className="text-body-sm" style={{ marginTop: 8 }}>No high-risk tasks detected!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
