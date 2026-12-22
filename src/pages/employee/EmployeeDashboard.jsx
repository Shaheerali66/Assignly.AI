import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { formatTimer } from '../../utils/aiEngine';
import { PriorityBadge, WorkloadBar, EmptyState } from '../../components/ui/FlatUI';
import './EmployeeDashboard.css';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const {
    projects,
    getEmployeeById,
    getTasksByEmployee,
    updateTask,
    updateTaskProgress,
    startTask,
    pauseTask,
    resumeTask,
    submitTaskForReview,
    reportTaskBlocker,
  } = useApp();
  const { showToast } = useToast();

  const employeeId = USER_EMPLOYEE_MAP[user?.id] || 'e1';
  const employee = getEmployeeById(employeeId);
  const myTasks = getTasksByEmployee(employeeId);

  const [blockerTaskId, setBlockerTaskId] = useState(null);
  const [blockerReason, setBlockerReason] = useState('');
  const [, setTick] = useState(0);
  const timerRef = useRef(null);

  const runningCount = myTasks.filter(t => t.timeTracking?.isRunning).length;

  useEffect(() => {
    if (runningCount > 0) {
      timerRef.current = setInterval(() => setTick(n => n + 1), 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [runningCount]);

  const getLiveWorkedMs = (task) => {
    let total = task.timeTracking?.totalWorkedMs || 0;
    if (task.timeTracking?.isRunning && task.timeTracking?.lastResumedAt) {
      total += Date.now() - new Date(task.timeTracking.lastResumedAt).getTime();
    }
    return total;
  };

  const assignedCount = myTasks.filter(t => t.status !== TASK_STATUS.COMPLETED).length;
  const dueThisWeek = myTasks.filter(t => t.status !== TASK_STATUS.COMPLETED && t.deadline).slice(0, 4).length;
  const completedCount = myTasks.filter(t => t.status === TASK_STATUS.COMPLETED).length;

  const handleStatusChange = (taskId, nextStatus) => {
    if (nextStatus === TASK_STATUS.BLOCKED) {
      setBlockerTaskId(taskId);
      return;
    }
    updateTask(taskId, {
      status: nextStatus,
      ...(nextStatus === TASK_STATUS.COMPLETED ? { progress: 100 } : {}),
    });
    showToast(`Task status updated to ${nextStatus}.`, 'info');
  };

  const handleSubmitBlocker = (e) => {
    e.preventDefault();
    if (!blockerTaskId || !blockerReason.trim()) return;
    reportTaskBlocker(blockerTaskId, blockerReason.trim(), user);
    showToast('Blocker reported and manager notified.', 'warning');
    setBlockerTaskId(null);
    setBlockerReason('');
  };

  const handleSubmitWork = (taskId) => {
    submitTaskForReview(taskId);
    showToast('Work submitted for review.', 'success');
  };

  const getProjectName = (task) => {
    const p = projects.find(proj => proj.id === task.assignedProject || proj.taskIds?.includes(task.id));
    return p?.name || task.department || 'General';
  };

  return (
    <div className="employee-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Dashboard</h1>
          <p className="page-header-subtitle">
            Welcome back, {employee?.name || user?.name}. Update progress, report blockers, and submit completed work.
          </p>
        </div>
        <div className="page-header-actions">
          <Link to="/employee/profile" className="btn btn-secondary">My Profile &amp; Skills</Link>
          <Link to="/employee/tasks" className="btn btn-primary">All My Tasks</Link>
        </div>
      </div>

      {/* KPI Row (4 flat cards per spec) */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Assigned to Me</span>
          <div className="kpi-value">{assignedCount}</div>
          <span className="kpi-meta">Active tasks</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Due This Week</span>
          <div className="kpi-value">{dueThisWeek}</div>
          <span className="kpi-meta">Upcoming deadlines</span>
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Current Workload %</span>
          <div className="kpi-value">{employee?.workload || 0}%</div>
          <WorkloadBar value={employee?.workload || 0} showLabel={false} small />
        </div>

        <div className="kpi-card">
          <span className="kpi-label">Completed</span>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>
            {completedCount + (employee?.completedTasks || 0)}
          </div>
          <span className="kpi-meta">{completedCount} in current list</span>
        </div>
      </div>

      {/* Interactive My Tasks List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 className="section-heading">My Tasks</h2>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{myTasks.length} total tasks</span>
        </div>

        {myTasks.length === 0 ? (
          <EmptyState
            icon="assignment"
            title="No tasks assigned"
            description="New tasks assigned to you will appear here."
          />
        ) : (
          myTasks.map(task => (
            <div key={task.id} className="emp-task-row">
              <div className="emp-task-top">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Link to={`/tasks/${task.id}`} style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {task.title}
                    </Link>
                    <PriorityBadge priority={task.priority} />
                    {task.timeTracking?.isRunning && (
                      <span className="badge badge-success">
                        <span className="timer-dot-live" /> {formatTimer(getLiveWorkedMs(task))}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Project: {getProjectName(task)} · Deadline: {task.deadline || 'TBD'} · Est: {task.estimatedHours || 0}h
                  </div>
                </div>

                <Link to={`/tasks/${task.id}`} className="btn btn-ghost btn-sm">Open Details →</Link>
              </div>

              <div className="emp-task-controls">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)', minWidth: 56 }}>Progress</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={task.progress || 0}
                    className="flat-slider"
                    onChange={e => updateTaskProgress(task.id, Number(e.target.value))}
                    aria-label={`Progress for ${task.title}`}
                  />
                  <span style={{ fontSize: 12, fontWeight: 600, minWidth: 34, textAlign: 'right' }}>
                    {task.progress || 0}%
                  </span>
                </div>

                <select
                  className="select-field"
                  value={task.status === TASK_STATUS.UNDER_REVIEW ? TASK_STATUS.IN_PROGRESS : task.status}
                  onChange={e => handleStatusChange(task.id, e.target.value)}
                  aria-label={`Status for ${task.title}`}
                >
                  <option value={TASK_STATUS.TODO}>To Do</option>
                  <option value={TASK_STATUS.ASSIGNED}>Assigned</option>
                  <option value={TASK_STATUS.IN_PROGRESS}>In Progress</option>
                  <option value={TASK_STATUS.BLOCKED}>Blocked</option>
                  <option value={TASK_STATUS.COMPLETED}>Completed</option>
                </select>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {task.status === TASK_STATUS.ASSIGNED && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => startTask(task.id)}>
                      Start
                    </button>
                  )}
                  {task.status === TASK_STATUS.IN_PROGRESS && (
                    task.timeTracking?.isRunning ? (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => pauseTask(task.id)}>Pause</button>
                    ) : (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => resumeTask(task.id)}>Resume</button>
                    )
                  )}
                  {task.status !== TASK_STATUS.COMPLETED && (
                    <>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => setBlockerTaskId(task.id)}>
                        Report Blocker
                      </button>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSubmitWork(task.id)}>
                        Submit Work
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Blocker Modal */}
      {blockerTaskId && (
        <div className="overlay" onClick={() => setBlockerTaskId(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="section-heading">Report Blocker</h3>
              <button type="button" className="icon-btn" onClick={() => setBlockerTaskId(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleSubmitBlocker}>
              <div className="input-group">
                <label className="input-label">Blocker Description</label>
                <textarea
                  className="textarea-field"
                  placeholder="Describe what is blocking progress (missing API spec, dependency delay, overload, etc.)..."
                  value={blockerReason}
                  onChange={e => setBlockerReason(e.target.value)}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setBlockerTaskId(null)}>Cancel</button>
                <button type="submit" className="btn btn-danger">Submit Blocker</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
