import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { calculateRiskLevel, getRiskExplanation } from '../../utils/aiEngine';
import { Avatar, WorkloadBar, ProgressBar, StatusBadge, RiskBadge, EmptyState } from '../../components/ui/FlatUI';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import DeleteTaskModal from '../../components/DeleteTaskModal';
import './ManagerDashboard.css';

export default function ManagerDashboard() {
  const { user } = useAuth();
  const { tasks, employees, deleteTask, dataLoading, dataError, refreshData } = useApp();
  const { showToast } = useToast();
  const [taskToDelete, setTaskToDelete] = useState(null);

  const canDelete = ['manager', 'admin'].includes(user?.role);
  const hasTeamMembers = (t) => Array.isArray(t.teamMembers) && t.teamMembers.length > 0;

  const openTasks = tasks.filter(t => t.status !== 'Completed');
  const unassignedTasks = tasks.filter(t => !t.assignedTo && !hasTeamMembers(t) && t.status === 'To Do');
  const reviewTasks = tasks.filter(t => t.status === 'Under Review');
  const atRiskTasks = tasks.filter(t => calculateRiskLevel(t) === 'High' && t.status !== 'Completed');
  const pendingApprovals = unassignedTasks.length + reviewTasks.length;

  const avgWorkload = Math.round(
    employees.reduce((acc, e) => acc + (e.workload || 0), 0) / (employees.length || 1)
  );

  const activeTasks = tasks.filter(t => t.status !== 'Completed').slice(0, 7);

  const handleConfirmDelete = async (taskId) => {
    await deleteTask(taskId);
    showToast('Task deleted successfully.', 'success');
  };

  return (
    <div className="manager-dashboard">
      {dataLoading && <LoadingState message="Loading dashboard..." />}
      {dataError && <ErrorState message={dataError} onRetry={refreshData} />}
      <div className="dashboard-banner">
        <div>
          <h1 className="page-title">Manager Dashboard</h1>
          <p className="page-header-subtitle">
            Welcome back, {user?.name || 'Manager'}. Monitor active tasks, workload balance, and pending decisions.
          </p>
        </div>
        <div className="dashboard-banner-actions">
          <Link to="/manager/risks" className="btn btn-secondary">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>warning</span>
            Risk Alerts ({atRiskTasks.length})
          </Link>
          <Link to="/manager/tasks/new" className="btn btn-primary">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            New Task
          </Link>
        </div>
      </div>

      {dataLoading && <LoadingState message="Loading dashboard data..." />}
      {dataError && <ErrorState message={dataError} onRetry={refreshData} />}

      {/* 1. Top KPI Row */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Open Tasks</span>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>assignment</span>
          </div>
          <div className="kpi-value">{openTasks.length}</div>
          <div className="kpi-meta">
            <span>+2 this week (sample)</span>
            <Link to="/manager/tasks" style={{ color: 'var(--primary)', fontWeight: 500 }}>View</Link>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Avg. Team Workload</span>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--text-muted)' }}>speed</span>
          </div>
          <div className="kpi-value">{avgWorkload}%</div>
          <WorkloadBar value={avgWorkload} showLabel={false} small />
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">At-Risk Tasks</span>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--danger)' }}>warning</span>
          </div>
          <div className="kpi-value" style={{ color: atRiskTasks.length > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
            {atRiskTasks.length}
          </div>
          <div className="kpi-meta">
            {atRiskTasks.length > 0 ? (
              <span className="badge badge-danger">Needs Review</span>
            ) : (
              <span className="badge badge-success">On Track</span>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Pending Approvals</span>
            <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--warning)' }}>fact_check</span>
          </div>
          <div className="kpi-value">{pendingApprovals}</div>
          <div className="kpi-meta">
            <span>{unassignedTasks.length} unassigned · {reviewTasks.length} review</span>
            <Link to="/manager/ai-recommendations" style={{ color: 'var(--primary)', fontWeight: 500 }}>Review</Link>
          </div>
        </div>
      </div>

      {/* 2. Main Split: 65% Active Tasks Table / 35% AI Alerts & Pending Decisions */}
      <div className="dashboard-main-split">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="dashboard-card-header" style={{ padding: '16px 16px 0', marginBottom: 12 }}>
            <h2 className="section-heading">Active Tasks</h2>
            <Link to="/manager/tasks" style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 500 }}>
              View all tasks →
            </Link>
          </div>
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Assignee</th>
                  <th>Required Skill</th>
                  <th style={{ minWidth: 120 }}>Progress</th>
                  <th>Status</th>
                  <th>Deadline</th>
                  {canDelete && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {activeTasks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canDelete ? 7 : 6}
                      style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}
                    >
                      No active tasks right now.
                    </td>
                  </tr>
                ) : (
                  activeTasks.map(task => {
                    const assignee = employees.find(e => e.id === task.assignedTo);
                    const risk = calculateRiskLevel(task);
                    return (
                      <tr key={task.id}>
                        <td>
                          <Link
                            to={`/tasks/${task.id}`}
                            style={{ fontWeight: 600, color: 'var(--text-primary)' }}
                          >
                            {task.title}
                          </Link>
                        </td>
                        <td>
                          {assignee ? (
                            <div className="user-pill">
                              <Avatar src={assignee.avatar} name={assignee.name} size="sm" />
                              <span style={{ color: 'var(--text-primary)' }}>{assignee.name}</span>
                            </div>
                          ) : hasTeamMembers(task) ? (
                            <span className="badge badge-info">Team ({task.teamMembers.length})</span>
                          ) : (
                            <Link to={`/manager/recommendations/${task.id}`} style={{ color: 'var(--primary)', fontSize: 13, fontWeight: 500 }}>
                              Assign →
                            </Link>
                          )}
                        </td>
                        <td>
                          {task.requiredSkills?.[0] ? (
                            <span className="skill-chip">{task.requiredSkills[0]}</span>
                          ) : '—'}
                        </td>
                        <td>
                          <ProgressBar value={task.progress} tone={risk === 'High' ? 'danger' : 'primary'} small />
                        </td>
                        <td>
                          <StatusBadge status={task.status} />
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                          {task.deadline || '—'}
                        </td>
                        {canDelete && (
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTaskToDelete(task);
                              }}
                              title="Delete task"
                              style={{
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                backgroundColor: '#fef2f2',
                                padding: '4px 10px',
                                fontSize: 12,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>delete</span>
                              Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="dashboard-card-header">
            <h2 className="section-heading">AI Alerts &amp; Decisions</h2>
            <Link to="/manager/risks" style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 500 }}>
              Risk Center
            </Link>
          </div>
          <div className="alerts-list">
            {unassignedTasks.slice(0, 2).map(t => (
              <div key={t.id} className="alert-card info">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{t.title}</span>
                  <span className="badge badge-primary">Match Ready</span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Task is unassigned. Review top candidate recommendations and approve assignment.
                </p>
                <div style={{ marginTop: 4 }}>
                  <Link to={`/manager/recommendations/${t.id}`} className="btn btn-secondary btn-sm">
                    Review
                  </Link>
                </div>
              </div>
            ))}

            {atRiskTasks.slice(0, 3).map(t => (
              <div key={t.id} className="alert-card danger">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{t.title}</span>
                  <RiskBadge risk="High" />
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {getRiskExplanation(t)}
                </p>
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <Link to={`/manager/recommendations/${t.id}`} className="btn btn-secondary btn-sm">
                    Review
                  </Link>
                </div>
              </div>
            ))}

            {unassignedTasks.length === 0 && atRiskTasks.length === 0 && (
              <EmptyState
                icon="check_circle"
                title="No pending alerts"
                description="All active tasks are currently assigned and on track."
              />
            )}
          </div>
        </div>
      </div>

      {/* 3. Bottom Row: Team Workload Horizontal Bars */}
      <div className="card">
        <div className="dashboard-card-header">
          <div>
            <h2 className="section-heading">Team Workload</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Green &lt;50% (Available) · Amber 50–75% (Moderate) · Red &gt;80% (Overloaded)
            </p>
          </div>
          <Link to="/manager/employees" style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 500 }}>
            Directory →
          </Link>
        </div>

        <div className="workload-list">
          {employees.filter(e => e.status !== 'deactivated').map(emp => (
            <div key={emp.id} className="workload-row">
              <div className="workload-row-top">
                <div className="user-pill">
                  <Avatar src={emp.avatar} name={emp.name} size="sm" />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{emp.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{emp.title} · {emp.activeTasks} tasks</div>
                  </div>
                </div>
                <span className={`badge ${emp.workload > 80 ? 'badge-danger' : emp.workload >= 50 ? 'badge-warning' : 'badge-success'}`}>
                  {emp.workload > 80 ? 'Overloaded' : emp.workload >= 50 ? 'Moderate' : 'Available'}
                </span>
              </div>
              <WorkloadBar value={emp.workload} small />
            </div>
          ))}
        </div>
      </div>

      <DeleteTaskModal
        task={taskToDelete}
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}