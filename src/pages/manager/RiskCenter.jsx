import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { calculateRiskLevel, getRiskExplanation, rankCandidates } from '../../utils/aiEngine';
import { Avatar, RiskBadge, EmptyState } from '../../components/ui/FlatUI';
import './ManagerDashboard.css';

export default function RiskCenter() {
  const {
    tasks,
    employees,
    reassignmentHistory,
    dismissedRisks,
    reassignTask,
    reviewReassignment,
    dismissRiskAlert,
    restoreRiskAlert,
  } = useApp();
  const { showToast } = useToast();
  const [tab, setTab] = useState('alerts');
  const [busyId, setBusyId] = useState(null);

  const activeRiskTasks = tasks.filter(
    (t) => t.status !== 'Completed' && calculateRiskLevel(t) !== 'Low'
  );
  const atRiskTasks = activeRiskTasks.filter((t) => !dismissedRisks.includes(t.id));
  const dismissedTasks = activeRiskTasks.filter((t) => dismissedRisks.includes(t.id));

  const pendingReassignCount = reassignmentHistory.filter(
    (r) => r.status === 'pending'
  ).length;

  const activeEmployees = employees.filter((e) => e.status !== 'deactivated');

  const handleApproveReassign = async (task, backup) => {
    setBusyId(task.id);
    try {
      const reason = `Risk alert mitigation: ${getRiskExplanation(task)}`;
      const res = await reassignTask(task.id, backup.employee.id, reason);
      showToast(
        res?.status === 'pending'
          ? `Reassignment request submitted for "${task.title}".`
          : `Reassigned "${task.title}" to ${backup.employee.name}.`,
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Failed to reassign task.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleKeepCurrent = async (task) => {
    setBusyId(task.id);
    try {
      await dismissRiskAlert(task.id);
      showToast(`Dismissed risk alert for "${task.title}".`, 'info');
    } catch (err) {
      showToast(err.message || 'Failed to dismiss risk alert.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreAlert = async (task) => {
    setBusyId(task.id);
    try {
      await restoreRiskAlert(task.id);
      showToast(`Restored risk alert for "${task.title}".`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to restore risk alert.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewRequest = async (entry, nextStatus) => {
    setBusyId(entry.id);
    try {
      await reviewReassignment(entry.id, nextStatus);
      showToast(
        nextStatus === 'completed'
          ? `Approved reassignment for "${entry.taskTitle || entry.taskId}".`
          : `Rejected reassignment request.`,
        nextStatus === 'completed' ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err.message || 'Failed to update reassignment request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const statusBadgeClass = (status) => {
    if (status === 'completed') return 'badge-success';
    if (status === 'rejected') return 'badge-danger';
    return 'badge-warning';
  };

  return (
    <div className="manager-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Risk &amp; Reassignment</h1>
          <p className="page-header-subtitle">
            Review deadline risks, overloaded assignees, pending reassignment requests, and suggested backups.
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
          Reassignment History ({reassignmentHistory.length}
          {pendingReassignCount > 0 ? ` · ${pendingReassignCount} pending` : ''})
        </button>
      </div>

      {tab === 'alerts' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {atRiskTasks.length === 0 ? (
            <EmptyState
              icon="check_circle"
              title="No active risk alerts."
              description="All visible tasks are currently on track."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {atRiskTasks.map((task) => {
                const assignee = employees.find((e) => e.id === task.assignedTo);
                const risk = calculateRiskLevel(task);
                const backup = rankCandidates(
                  activeEmployees.filter((e) => e.id !== task.assignedTo),
                  task
                )[0];
                const isBusy = busyId === task.id;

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
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <Link
                          to={`/tasks/${task.id}`}
                          className="section-heading"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {task.title}
                        </Link>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                          Current Assignee: <strong>{assignee?.name || 'Unassigned'}</strong>
                          {assignee ? ` (${assignee.workload}% load)` : ''} · Deadline:{' '}
                          <strong>{task.deadline || 'N/A'}</strong> · Progress:{' '}
                          <strong>{task.progress}%</strong>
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
                      {assignee &&
                        assignee.workload > 75 &&
                        ` Assignee workload is currently ${assignee.workload}%.`}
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
                            <div
                              style={{
                                fontSize: 11,
                                color: 'var(--text-muted)',
                                textTransform: 'uppercase',
                                fontWeight: 600,
                              }}
                            >
                              Suggested Backup Candidate
                            </div>
                            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                              {backup.employee.name} ·{' '}
                              <span style={{ color: 'var(--primary)' }}>{backup.finalScore}% Match</span>
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              Available capacity: {100 - backup.employee.workload}% · Impact:{' '}
                              {backup.employee.workload < 65
                                ? 'Improves deadline feasibility'
                                : 'Moderate load after transfer'}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleApproveReassign(task, backup)}
                          >
                            {isBusy ? 'Saving...' : 'Approve Reassignment'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy}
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
          )}

          {dismissedTasks.length > 0 && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 className="card-title">Dismissed Alerts ({dismissedTasks.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {dismissedTasks.map((task) => (
                  <div
                    key={task.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 10px',
                      border: '1px solid var(--border-default)',
                      borderRadius: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{task.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Deadline: {task.deadline || 'N/A'} · Progress: {task.progress}%
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyId === task.id}
                      onClick={() => handleRestoreAlert(task)}
                    >
                      Restore Alert
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : reassignmentHistory.length === 0 ? (
        <EmptyState
          icon="history"
          title="No reassignment history yet"
          description="Approved and pending task reassignments will be logged here."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>From</th>
                <th>To</th>
                <th>Status</th>
                <th>Reason</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reassignmentHistory.map((entry) => {
                const rawDate = entry.date || entry.createdAt;
                const formattedDate = rawDate
                  ? new Date(rawDate).toLocaleDateString()
                  : '—';
                const isPending = entry.status === 'pending';
                return (
                  <tr key={entry.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {entry.taskTitle || entry.taskId}
                    </td>
                    <td>{entry.fromEmployeeName || 'Unassigned'}</td>
                    <td style={{ fontWeight: 500, color: 'var(--primary)' }}>
                      {entry.toEmployeeName || entry.toEmployeeId}
                    </td>
                    <td>
                      <span className={`badge ${statusBadgeClass(entry.status)}`}>
                        {entry.status || 'completed'}
                      </span>
                    </td>
                    <td>{entry.reason || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>{formattedDate}</td>
                    <td>
                      {isPending ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === entry.id}
                            onClick={() => handleReviewRequest(entry, 'completed')}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={busyId === entry.id}
                            onClick={() => handleReviewRequest(entry, 'rejected')}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {entry.approvedByName ? `By ${entry.approvedByName}` : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}