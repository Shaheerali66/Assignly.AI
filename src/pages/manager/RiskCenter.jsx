import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { calculateRiskLevel, getRiskExplanation, rankCandidates } from '../../utils/aiEngine';
import { Avatar, RiskBadge, EmptyState } from '../../components/ui/FlatUI';
import './ManagerDashboard.css';

export default function RiskCenter() {
  const { tasks, employees, reassignmentHistory, dismissedRisks, reassignTask, addReassignmentHistory, dismissRiskAlert } = useApp();
  const { showToast } = useToast();
  const [tab, setTab] = useState('alerts');

  const atRiskTasks = tasks.filter(
    t => t.status !== 'Completed' && calculateRiskLevel(t) !== 'Low' && !dismissedRisks.includes(t.id)
  );

  const activeEmployees = employees.filter(e => e.status !== 'deactivated');

  const handleApproveReassign = (task, backup, currentAssignee) => {
    reassignTask(task.id, backup.employee.id);
    addReassignmentHistory({
      taskId: task.id,
      taskTitle: task.title,
      fromName: currentAssignee?.name || 'Unassigned',
      toName: backup.employee.name,
      reason: `Risk alert mitigation: ${getRiskExplanation(task)}`,
    });
    showToast(`Reassigned "${task.title}" to ${backup.employee.name}.`, 'success');
  };

  const handleKeepCurrent = (task) => {
    dismissRiskAlert(task.id);
    showToast(`Kept current assignee for "${task.title}".`, 'info');
  };

  return (
    <div className="manager-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Risk &amp; Reassignment</h1>
          <p className="page-header-subtitle">
            Review deadline risks, overloaded assignees, and suggested backup candidates.
          </p>
        </div>
      </div>

      <div className="flat-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'alerts'}
          className={`flat-tab ${tab === 'alerts' ? 'active' : ''}`}
          onClick={() => setTab('alerts')}
        >
          Active Risk Alerts ({atRiskTasks.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={`flat-tab ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          Reassignment History ({reassignmentHistory.length})
        </button>
      </div>

      {tab === 'alerts' ? (
        atRiskTasks.length === 0 ? (
          <EmptyState
            icon="check_circle"
            title="No active risk alerts."
            description="All tasks are currently on track."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {atRiskTasks.map(task => {
              const assignee = employees.find(e => e.id === task.assignedTo);
              const risk = calculateRiskLevel(task);
              const backup = rankCandidates(
                activeEmployees.filter(e => e.id !== task.assignedTo),
                task
              )[0];

              return (
                <div
                  key={task.id}
                  className="card"
                  style={{
                    borderLeft: `4px solid ${risk === 'High' ? 'var(--danger)' : 'var(--warning)'}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <Link to={`/tasks/${task.id}`} className="section-heading" style={{ color: 'var(--text-primary)' }}>
                        {task.title}
                      </Link>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                        Current Assignee: <strong>{assignee?.name || 'Unassigned'}</strong>
                        {assignee ? ` (${assignee.workload}% load)` : ''} · Deadline: <strong>{task.deadline || 'N/A'}</strong> · Progress: <strong>{task.progress}%</strong>
                      </div>
                    </div>
                    <RiskBadge risk={risk} />
                  </div>

                  <div
                    style={{
                      padding: '10px 12px',
                      background: risk === 'High' ? 'var(--danger-soft)' : 'var(--warning-soft)',
                      borderRadius: 6,
                      fontSize: 13,
                      color: risk === 'High' ? '#991B1B' : '#92400E',
                    }}
                  >
                    <strong>Risk Reason:</strong> {getRiskExplanation(task)}
                    {assignee && assignee.workload > 75 && ` Assignee workload is currently ${assignee.workload}%.`}
                  </div>

                  {backup && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        flexWrap: 'wrap',
                        padding: 12,
                        background: 'var(--bg-app)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 8,
                      }}
                    >
                      <div className="user-pill">
                        <Avatar src={backup.employee.avatar} name={backup.employee.name} size="md" />
                        <div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                            Suggested Backup Candidate
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                            {backup.employee.name} · <span style={{ color: 'var(--primary)' }}>{backup.finalScore}% Match</span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            Available capacity: {100 - backup.employee.workload}% · Impact: {backup.employee.workload < 65 ? 'Improves deadline feasibility' : 'Moderate load after transfer'}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleApproveReassign(task, backup, assignee)}
                        >
                          Approve Reassignment
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleKeepCurrent(task)}
                        >
                          Keep Current Assignee
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : reassignmentHistory.length === 0 ? (
        <EmptyState
          icon="history"
          title="No reassignment history yet"
          description="Approved task reassignments will be logged here."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>From</th>
                <th>To</th>
                <th>Reason</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {reassignmentHistory.map(entry => (
                <tr key={entry.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{entry.taskTitle}</td>
                  <td>{entry.fromName}</td>
                  <td style={{ fontWeight: 500, color: 'var(--primary)' }}>{entry.toName}</td>
                  <td>{entry.reason}</td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                    {new Date(entry.date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
