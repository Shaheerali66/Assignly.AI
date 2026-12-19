import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { formatDuration, formatTimer } from '../../utils/aiEngine';
import './EmployeeDashboard.css';

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const { tasks, getEmployeeById, getTasksByEmployee, startTask, pauseTask, resumeTask, submitTaskForReview, updateTaskProgress } = useApp();

  // Map logged-in user to employee ID
  const employeeId = USER_EMPLOYEE_MAP[user?.id] || 'e1';
  const employee = getEmployeeById(employeeId);
  const myTasks = getTasksByEmployee(employeeId);

  const activeTasks = myTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS || t.status === TASK_STATUS.ASSIGNED);
  const reviewTasks = myTasks.filter(t => t.status === TASK_STATUS.UNDER_REVIEW);
  const completedTasks = myTasks.filter(t => t.status === TASK_STATUS.COMPLETED);
  const primaryTask = activeTasks[0] || myTasks[0];

  // Live timer state
  const [timerTick, setTimerTick] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    // Tick every second to update running timers
    const hasRunning = myTasks.some(t => t.timeTracking?.isRunning);
    if (hasRunning) {
      timerRef.current = setInterval(() => setTimerTick(prev => prev + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [myTasks.filter(t => t.timeTracking?.isRunning).length]); // eslint-disable-line

  const getLiveWorkedMs = (task) => {
    let total = task.timeTracking?.totalWorkedMs || 0;
    if (task.timeTracking?.isRunning && task.timeTracking?.lastResumedAt) {
      total += Date.now() - new Date(task.timeTracking.lastResumedAt).getTime();
    }
    return total;
  };

  const getStatusAction = (task) => {
    switch (task.status) {
      case TASK_STATUS.ASSIGNED:
        return (
          <button className="btn btn-primary btn-sm" onClick={() => startTask(task.id)}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>play_arrow</span> Start Task
          </button>
        );
      case TASK_STATUS.IN_PROGRESS:
        return (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {task.timeTracking?.isRunning ? (
              <button className="btn btn-secondary btn-sm" onClick={() => pauseTask(task.id)}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>pause</span> Pause
              </button>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={() => resumeTask(task.id)}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>play_arrow</span> Resume
              </button>
            )}
            <button className="btn btn-ai btn-sm" onClick={() => submitTaskForReview(task.id)}>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>send</span> Submit
            </button>
          </div>
        );
      case TASK_STATUS.UNDER_REVIEW:
        return (
          <span className="badge badge-medium" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>hourglass_top</span> Waiting for Review
          </span>
        );
      case TASK_STATUS.COMPLETED:
        return (
          <span className="badge badge-low" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>check_circle</span> Completed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="employee-dashboard">
      {/* Top Welcome Banner */}
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28, lineHeight: '36px' }}>
            Welcome back, {employee?.name || 'Employee'} 👋
          </h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Here is your daily workflow overview and active tasks.
          </p>
        </div>
        <div className="dashboard-banner-actions">
          <Link to="/employee/tasks" className="btn btn-primary">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>assignment</span>
            My Tasks ({activeTasks.length})
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="metrics-grid">
        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Active Tasks</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>assignment</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{activeTasks.length}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--primary)' }}>In Progress & Assigned</span>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Under Review</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--warning)' }}>rate_review</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{reviewTasks.length}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--warning)' }}>Awaiting manager approval</span>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Completed</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--success)' }}>task_alt</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{completedTasks.length || employee?.completedTasks || 0}</div>
          <div className="metric-card-footer">
            <span className="text-caption" style={{ color: 'var(--success)' }}>Great momentum!</span>
          </div>
        </div>

        <div className="metric-card card">
          <div className="metric-card-header">
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Workload Capacity</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)' }}>donut_large</span>
          </div>
          <div className="metric-card-value text-display-lg" style={{ fontSize: 32 }}>{employee?.workload || 45}%</div>
          <div className="metric-card-footer">
            <div className="progress-bar">
              <div className="progress-bar-fill ai" style={{ width: `${employee?.workload || 45}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Today's Focus Card */}
      {primaryTask && (
        <div className="focus-card card-ai animate-fade-up">
          <div className="focus-header">
            <span className="badge badge-ai">
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>star</span> TODAY'S FOCUS
            </span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>
              Due {primaryTask.deadline ? new Date(primaryTask.deadline).toLocaleDateString() : 'Soon'}
            </span>
          </div>

          <h2 className="text-headline-md" style={{ marginTop: 12 }}>{primaryTask.title}</h2>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            {primaryTask.description}
          </p>

          {/* Timer Display */}
          <div className="focus-timer-wrap" style={{ marginTop: 16 }}>
            <div className="focus-timer-row">
              <div className="timer-display">
                {primaryTask.timeTracking?.isRunning && (
                  <span className="timer-pulse" />
                )}
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: primaryTask.timeTracking?.isRunning ? 'var(--success)' : 'var(--on-surface-variant)' }}>timer</span>
                <span className="text-headline-md" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22 }}>
                  {formatTimer(getLiveWorkedMs(primaryTask))}
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Estimated</div>
                <div className="text-body-sm" style={{ fontWeight: 600 }}>{primaryTask.estimatedHours || 0}h</div>
              </div>
            </div>

            {/* Progress + Time stats */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, marginBottom: 6 }}>
              <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Progress</span>
              <span className="text-body-sm" style={{ fontWeight: 600 }}>{primaryTask.progress}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-bar-fill ai" style={{ width: `${primaryTask.progress}%` }} />
            </div>

            {/* Time Worked vs Estimated */}
            <div className="time-stats-row" style={{ marginTop: 12 }}>
              <div className="time-stat">
                <span className="text-caption">Time Worked</span>
                <span className="text-body-sm" style={{ fontWeight: 600, color: 'var(--primary)' }}>{formatDuration(getLiveWorkedMs(primaryTask))}</span>
              </div>
              <div className="time-stat">
                <span className="text-caption">Sessions</span>
                <span className="text-body-sm" style={{ fontWeight: 600 }}>{primaryTask.timeTracking?.sessions?.length || 0}</span>
              </div>
              <div className="time-stat">
                <span className="text-caption">Status</span>
                <span className={`badge badge-${primaryTask.status === TASK_STATUS.IN_PROGRESS ? (primaryTask.timeTracking?.isRunning ? 'low' : 'medium') : primaryTask.status === TASK_STATUS.ASSIGNED ? 'high' : 'low'}`} style={{ fontSize: 10 }}>
                  {primaryTask.timeTracking?.isRunning ? 'Running' : primaryTask.status}
                </span>
              </div>
            </div>
          </div>

          {/* Task Action Buttons */}
          <div className="focus-actions" style={{ marginTop: 16 }}>
            {getStatusAction(primaryTask)}
          </div>
        </div>
      )}

      {/* Main Employee Content Grid */}
      <div className="employee-content-grid">
        {/* Left Column: Tasks Table */}
        <div className="employee-col-left">
          <div className="employee-card card">
            <div className="dashboard-card-header">
              <h2 className="text-headline-md" style={{ fontSize: 18 }}>My Tasks</h2>
              <Link to="/employee/tasks" className="text-body-sm" style={{ color: 'var(--primary)' }}>View All Tasks →</Link>
            </div>

            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Task</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Time</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {myTasks.slice(0, 8).map(t => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{t.title}</div>
                      </td>
                      <td><span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span></td>
                      <td>
                        <span className="text-caption" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          {t.timeTracking?.isRunning && <span className="timer-dot-live" />}
                          {t.status}
                        </span>
                      </td>
                      <td>
                        <span className="text-caption" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                          {formatDuration(getLiveWorkedMs(t))}
                        </span>
                      </td>
                      <td>{getStatusAction(t)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Performance Card */}
          <div className="employee-card card" style={{ marginTop: 24 }}>
            <h2 className="text-headline-md" style={{ fontSize: 18, marginBottom: 16 }}>Performance & Feedback</h2>
            <div className="perf-metrics-grid">
              <div className="perf-metric">
                <span className="text-caption">Overall Rating</span>
                <span className="text-display-lg" style={{ fontSize: 28, color: 'var(--primary)' }}>
                  {employee?.performance?.rating || 4.7} / 5.0
                </span>
              </div>
              <div className="perf-metric">
                <span className="text-caption">Quality Score</span>
                <span className="text-display-lg" style={{ fontSize: 28, color: 'var(--tertiary)' }}>
                  {employee?.performance?.quality || 92}%
                </span>
              </div>
              <div className="perf-metric">
                <span className="text-caption">Timeliness</span>
                <span className="text-display-lg" style={{ fontSize: 28, color: 'var(--success)' }}>
                  {employee?.performance?.timeliness || 88}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Skills & Activity */}
        <div className="employee-col-right">
          {/* Skills Card */}
          <div className="employee-card card">
            <h2 className="text-headline-md" style={{ fontSize: 18, marginBottom: 16 }}>Skill Profile</h2>
            <div className="skills-list">
              {employee?.skills?.map((s, i) => (
                <div key={i} className="skill-item">
                  <div className="skill-label">
                    <span className="text-body-sm" style={{ fontWeight: 500 }}>{s.name}</span>
                    <span className="text-caption" style={{ fontWeight: 600 }}>{s.proficiency}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${s.proficiency}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Work Sessions Timeline */}
          <div className="employee-card card" style={{ marginTop: 24 }}>
            <h2 className="text-headline-md" style={{ fontSize: 18, marginBottom: 16 }}>Recent Activity</h2>
            <div className="activity-timeline">
              {myTasks
                .flatMap(t => (t.activityHistory || []).map(a => ({ ...a, taskTitle: t.title })))
                .sort((a, b) => new Date(b.at) - new Date(a.at))
                .slice(0, 6)
                .map((act, i) => {
                  const icons = {
                    created: 'add_circle', assigned: 'assignment_ind', started: 'play_circle',
                    submitted: 'send', approved: 'check_circle', revision_requested: 'edit_note',
                    team_assigned: 'groups', reassigned: 'swap_horiz',
                  };
                  return (
                    <div key={i} className="activity-item">
                      <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>{icons[act.action] || 'info'}</span>
                      <div>
                        <div className="text-body-sm" style={{ fontWeight: 500 }}>{act.details}</div>
                        <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>
                          {act.taskTitle} • {new Date(act.at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
