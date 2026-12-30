import { useState, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { rankCandidates, simulateWhatIf } from '../../utils/aiEngine';
import { TASK_STATUS } from '../../types/constants';
import { Avatar, ProgressBar, PriorityBadge, EmptyState, WorkloadBar } from '../../components/ui/FlatUI';
import './AIRecommendations.css';

export default function AIRecommendations() {
  const { employees, tasks, assignTaskIndividual, reassignTask } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { taskId: routeTaskId } = useParams();

  const [selectedTaskId, setSelectedTaskId] = useState(routeTaskId || '');
  const [assigningId, setAssigningId] = useState(null);

  const targetTask = useMemo(() => {
    const id = routeTaskId || selectedTaskId;
    if (id) {
      const found = tasks.find((t) => t.id === id);
      if (found) return found;
    }
    const unassigned = tasks.find((t) => t.status === TASK_STATUS.TODO && !t.assignedTo);
    return unassigned || tasks[0] || null;
  }, [routeTaskId, selectedTaskId, tasks]);

  const activeEmployees = employees.filter((e) => e.status !== 'deactivated');
  const rankedCandidates = targetTask ? rankCandidates(activeEmployees, targetTask).slice(0, 5) : [];

  const [compareOpen, setCompareOpen] = useState(false);
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleOpenCompare = (empId) => {
    const first = empId || rankedCandidates[0]?.employee.id || '';
    const second =
      rankedCandidates.find((c) => c.employee.id !== first)?.employee.id ||
      rankedCandidates[0]?.employee.id ||
      '';
    setCompareA(first);
    setCompareB(second);
    setCompareOpen(true);
  };

  const handleApproveAssign = async (empId) => {
    if (!targetTask || assigningId) return;
    const emp = employees.find((e) => e.id === empId);
    const score = rankedCandidates.find((c) => c.employee.id === empId)?.finalScore;
    setAssigningId(empId);
    try {
      if (targetTask.assignedTo && targetTask.assignedTo !== empId) {
        const res = await reassignTask(
          targetTask.id,
          empId,
          'Manager approved reassignment via AI Recommendations.'
        );
        showToast(
          res?.status === 'pending'
            ? `Reassignment request submitted for ${emp?.name || 'employee'}.`
            : `Reassigned "${targetTask.title}" to ${emp?.name || 'employee'}.`,
          'success'
        );
      } else {
        await assignTaskIndividual(targetTask.id, empId, { auto: false, matchScore: score });
        showToast(`Assigned "${targetTask.title}" to ${emp?.name || 'employee'}.`, 'success');
      }
      setCompareOpen(false);
      navigate('/manager/tasks');
    } catch (err) {
      showToast(err.message || 'Failed to assign task.', 'error');
    } finally {
      setAssigningId(null);
    }
  };

  const handleRejectSubmit = (empId) => {
    const emp = employees.find((e) => e.id === empId);
    showToast(
      `Skipped ${emp?.name || 'candidate'}${rejectReason ? ` — "${rejectReason}"` : ''}.`,
      'info'
    );
    setRejectingId(null);
    setRejectReason('');
  };

  const simA =
    targetTask && compareA
      ? simulateWhatIf(
        activeEmployees.find((e) => e.id === compareA) || rankedCandidates[0]?.employee,
        targetTask,
        activeEmployees
      )
      : null;
  const simB =
    targetTask && compareB
      ? simulateWhatIf(
        activeEmployees.find((e) => e.id === compareB) || rankedCandidates[1]?.employee,
        targetTask,
        activeEmployees
      )
      : null;

  if (!targetTask) {
    return (
      <EmptyState
        icon="psychology"
        title="No tasks available for matching"
        description="Create a task first to view ranked candidate recommendations."
        actionLabel="Create Task"
        onAction={() => navigate('/manager/tasks/new')}
      />
    );
  }

  return (
    <div className="ai-rec-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">AI Recommendations</h1>
          <p className="page-header-subtitle">
            Review ranked candidates, flat score breakdowns, and explainable reasons before approving.
          </p>
        </div>
        <div className="page-header-actions">
          <select
            className="select-field"
            style={{ width: 240 }}
            value={targetTask.id}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            aria-label="Select task"
          >
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => handleOpenCompare(rankedCandidates[0]?.employee.id)}
          >
            Compare Top 2
          </button>
        </div>
      </div>

      {/* Task Summary Banner */}
      <div className="task-summary-banner">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 className="section-heading">{targetTask.title}</h2>
            <PriorityBadge priority={targetTask.priority} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(targetTask.requiredSkills || []).map((s) => (
              <span key={s} className="skill-chip skill-chip-primary">
                {s}
              </span>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 20, fontSize: 13 }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Deadline</div>
            <div style={{ fontWeight: 600 }}>{targetTask.deadline || 'TBD'}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Effort Estimate</div>
            <div style={{ fontWeight: 600 }}>{targetTask.estimatedHours || 0}h</div>
          </div>
        </div>
      </div>

      {/* Ranked Candidate Cards */}
      <div className="candidate-list">
        {rankedCandidates.map((cand, idx) => {
          const isTop = idx === 0;
          const isBusy = assigningId === cand.employee.id;
          return (
            <div key={cand.employee.id} className={`candidate-card ${isTop ? 'top-rank' : ''}`}>
              <div className="candidate-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar src={cand.employee.avatar} name={cand.employee.name} size="lg" />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`badge ${isTop ? 'badge-primary' : 'badge-neutral'}`}>
                        #{idx + 1} {isTop ? 'Best Match' : 'Candidate'}
                      </span>
                      <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {cand.employee.name}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {cand.employee.title} · {cand.employee.department}
                    </div>
                  </div>
                </div>

                <div className="candidate-score-box">
                  <span className="candidate-score-val">{cand.finalScore}% Match</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Illustrative weighted score
                  </span>
                </div>
              </div>

              {/* 4 Flat Mini-Bars */}
              <div className="breakdown-grid-4">
                <div className="breakdown-mini">
                  <div className="breakdown-mini-top">
                    <span>Skill Match</span>
                    <span>{cand.breakdown.skillMatch}%</span>
                  </div>
                  <ProgressBar value={cand.breakdown.skillMatch} tone="primary" showLabel={false} small />
                </div>
                <div className="breakdown-mini">
                  <div className="breakdown-mini-top">
                    <span>Availability</span>
                    <span>{cand.breakdown.availability}%</span>
                  </div>
                  <ProgressBar value={cand.breakdown.availability} tone="success" showLabel={false} small />
                </div>
                <div className="breakdown-mini">
                  <div className="breakdown-mini-top">
                    <span>Current Workload</span>
                    <span>{cand.employee.workload}%</span>
                  </div>
                  <WorkloadBar value={cand.employee.workload} showLabel={false} small />
                </div>
                <div className="breakdown-mini">
                  <div className="breakdown-mini-top">
                    <span>Relevant Experience</span>
                    <span>{cand.breakdown.experience}%</span>
                  </div>
                  <ProgressBar value={cand.breakdown.experience} tone="primary" showLabel={false} small />
                </div>
              </div>

              {/* Explainable AI Box */}
              <div className="explain-box">
                <strong style={{ color: 'var(--primary)' }}>
                  Why {cand.employee.name.split(' ')[0]} ranked #{idx + 1}:
                </strong>{' '}
                {cand.explanation.slice(0, 2).join(' ')}
                {cand.employee.workload > 75 && (
                  <span style={{ color: 'var(--danger)', fontWeight: 500 }}>
                    {' '}
                    Caution: Current workload is high ({cand.employee.workload}%).
                  </span>
                )}
              </div>

              {/* Footer Actions */}
              <div className="candidate-footer">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={Boolean(assigningId)}
                  onClick={() => handleApproveAssign(cand.employee.id)}
                >
                  {isBusy ? 'Assigning...' : 'Approve & Assign'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleOpenCompare(cand.employee.id)}
                >
                  Compare
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--text-muted)' }}
                  onClick={() => setRejectingId(rejectingId === cand.employee.id ? null : cand.employee.id)}
                >
                  Reject / Select Other
                </button>

                {rejectingId === cand.employee.id && (
                  <div className="reject-reason-row">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Optional reason for skipping candidate..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleRejectSubmit(cand.employee.id)}
                    >
                      Confirm
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* What-If Side-by-Side Comparison Modal */}
      {compareOpen && simA && simB && (
        <div className="overlay" onClick={() => setCompareOpen(false)}>
          <div className="modal-card modal-card-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="section-heading">What-If Candidate Comparison</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Side-by-side workload and deadline feasibility projection for &ldquo;{targetTask.title}&rdquo;.
                </p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setCompareOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="form-row-2" style={{ marginBottom: 16 }}>
              <div className="input-group">
                <label className="input-label">Candidate A</label>
                <select className="select-field" value={compareA} onChange={(e) => setCompareA(e.target.value)}>
                  {activeEmployees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Candidate B</label>
                <select className="select-field" value={compareB} onChange={(e) => setCompareB(e.target.value)}>
                  {activeEmployees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table" style={{ minWidth: 420 }}>
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>{simA.employee?.name}</th>
                    <th>{simB.employee?.name}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Match Score</td>
                    <td>
                      <strong>{simA.matchScore}%</strong>
                    </td>
                    <td>
                      <strong>{simB.matchScore}%</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Workload Before</td>
                    <td>{simA.employee?.workload}%</td>
                    <td>{simB.employee?.workload}%</td>
                  </tr>
                  <tr>
                    <td>Workload After Assignment</td>
                    <td
                      style={{
                        fontWeight: 600,
                        color: simA.projectedWorkload > 80 ? 'var(--danger)' : 'var(--text-primary)',
                      }}
                    >
                      {simA.projectedWorkload}%
                    </td>
                    <td
                      style={{
                        fontWeight: 600,
                        color: simB.projectedWorkload > 80 ? 'var(--danger)' : 'var(--text-primary)',
                      }}
                    >
                      {simB.projectedWorkload}%
                    </td>
                  </tr>
                  <tr>
                    <td>Deadline Feasibility</td>
                    <td>
                      <span
                        className={`badge ${simA.riskLevel === 'High'
                            ? 'badge-danger'
                            : simA.riskLevel === 'Medium'
                              ? 'badge-warning'
                              : 'badge-success'
                          }`}
                      >
                        {simA.riskLevel === 'High'
                          ? 'At Risk'
                          : simA.riskLevel === 'Medium'
                            ? 'Tight'
                            : 'Feasible'}{' '}
                        ({simA.deadlineSuccessProbability}%)
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${simB.riskLevel === 'High'
                            ? 'badge-danger'
                            : simB.riskLevel === 'Medium'
                              ? 'badge-warning'
                              : 'badge-success'
                          }`}
                      >
                        {simB.riskLevel === 'High'
                          ? 'At Risk'
                          : simB.riskLevel === 'Medium'
                            ? 'Tight'
                            : 'Feasible'}{' '}
                        ({simB.deadlineSuccessProbability}%)
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td>Note</td>
                    <td style={{ fontSize: 12 }}>{simA.recommendation}</td>
                    <td style={{ fontSize: 12 }}>{simB.recommendation}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setCompareOpen(false)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={Boolean(assigningId)}
                onClick={() => handleApproveAssign(simB.employee.id)}
              >
                Assign {simB.employee?.name?.split(' ')[0]}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={Boolean(assigningId)}
                onClick={() => handleApproveAssign(simA.employee.id)}
              >
                Assign {simA.employee?.name?.split(' ')[0]}
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
        Need to split this task across multiple specialists?{' '}
        <Link
          to={`/manager/team-assignment/${targetTask.id}`}
          style={{ color: 'var(--primary)', fontWeight: 500 }}
        >
          Open Team Assignment &amp; Decomposition →
        </Link>
      </div>
    </div>
  );
}