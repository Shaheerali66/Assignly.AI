import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { calculateRiskLevel, formatDuration } from '../../utils/aiEngine';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { Avatar, WorkloadBar, PriorityBadge, StatusBadge } from '../../components/ui/FlatUI';
import '../manager/ManagerDashboard.css';

export default function TeamLeadDashboard() {
  const { user } = useAuth();
  const { tasks, employees, teams, approveTask, requestRevision } = useApp();
  const { showToast } = useToast();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5';
  const myTeam = teams.find(t => t.lead === currentEmpId) || teams[0] || { name: 'Frontend Team', members: [] };

  const teamEmployees = employees.filter(e => myTeam.members?.includes(e.id) && e.status !== 'deactivated');
  const teamTasks = tasks.filter(
    t =>
      myTeam.members?.includes(t.assignedTo) ||
      t.teamLeadId === currentEmpId ||
      (t.teamMembers && t.teamMembers.some(m => myTeam.members?.includes(m.employeeId)))
  );

  const activeTasks = teamTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS || t.status === TASK_STATUS.ASSIGNED);
  const reviewTasks = teamTasks.filter(t => t.status === TASK_STATUS.UNDER_REVIEW);
  const atRiskTasks = teamTasks.filter(t => calculateRiskLevel(t) === 'High' && t.status !== TASK_STATUS.COMPLETED);

  return (
    <div className="manager-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Lead Dashboard — {myTeam.name}</h1>
          <p className="page-header-subtitle">
            Monitor team workload, active tasks, time tracking, and review submitted work.
          </p>
        </div>
        <div className="page-header-actions">
          <Link to="/team-lead/ai-insights" className="btn btn-secondary">AI Insights</Link>
          <Link to="/team-lead/team-tasks" className="btn btn-primary">Team Tasks ({teamTasks.length})</Link>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Team Members</span>
          <div className="kpi-value">{teamEmployees.length}</div>
          <span className="badge badge-success" style={{ width: 'fit-content' }}>Active Roster</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active Tasks</span>
          <div className="kpi-value">{activeTasks.length}</div>
          <span className="kpi-meta">Assigned &amp; in progress</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Under Review</span>
          <div className="kpi-value">{reviewTasks.length}</div>
          <span className="kpi-meta">Awaiting your review</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">At-Risk Tasks</span>
          <div className="kpi-value" style={{ color: atRiskTasks.length > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
            {atRiskTasks.length}
          </div>
          <span className={`badge ${atRiskTasks.length > 0 ? 'badge-danger' : 'badge-success'}`} style={{ width: 'fit-content' }}>
            {atRiskTasks.length > 0 ? 'Needs attention' : 'On schedule'}
          </span>
        </div>
      </div>

      <div className="dashboard-main-split">
        <div className="card">
          <div className="dashboard-card-header">
            <h2 className="section-heading">Team Members &amp; Workload</h2>
            <Link to="/team-lead/my-team" style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 500 }}>
              Manage Team →
            </Link>
          </div>
          <div className="workload-list" style={{ gridTemplateColumns: '1fr' }}>
            {teamEmployees.map(emp => (
              <div key={emp.id} className="workload-row">
                <div className="workload-row-top">
                  <div className="user-pill">
                    <Avatar src={emp.avatar} name={emp.name} size="sm" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{emp.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{emp.title} · {emp.activeTasks} active tasks</div>
                    </div>
                  </div>
                  <span className={`badge ${emp.workload > 80 ? 'badge-danger' : emp.workload >= 50 ? 'badge-warning' : 'badge-success'}`}>
                    {emp.workload}%
                  </span>
                </div>
                <WorkloadBar value={emp.workload} small showLabel={false} />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {reviewTasks.length > 0 && (
            <div className="card-ai">
              <div className="dashboard-card-header">
                <h2 className="section-heading">Pending Reviews</h2>
                <span className="badge badge-warning">{reviewTasks.length}</span>
              </div>
              <div className="alerts-list">
                {reviewTasks.map(t => (
                  <div key={t.id} className="alert-card">
                    <Link to={`/tasks/${t.id}`} style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t.title}
                    </Link>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Time logged: {formatDuration(t.timeTracking?.totalWorkedMs || 0)}
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => { approveTask(t.id); showToast(`Approved "${t.title}".`, 'success'); }}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => { requestRevision(t.id, 'Revision requested by Team Lead'); showToast(`Revision requested for "${t.title}".`, 'warning'); }}
                      >
                        Request Revision
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <div className="dashboard-card-header">
              <h2 className="section-heading">Recent Team Tasks</h2>
            </div>
            <div className="alerts-list">
              {teamTasks.slice(0, 6).map(t => (
                <div
                  key={t.id}
                  style={{
                    padding: 12,
                    border: '1px solid var(--border-default)',
                    borderRadius: 6,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Link to={`/tasks/${t.id}`} style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {t.title}
                    </Link>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                    <StatusBadge status={t.status} />
                    <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{t.progress}%</span>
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
