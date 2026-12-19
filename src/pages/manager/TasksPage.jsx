import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { calculateRiskLevel } from '../../utils/aiEngine';
import { TASK_STATUS } from '../../types/constants';
import './TasksPage.css';

export default function TasksPage() {
  const { tasks, employees, updateTask, approveTask, requestRevision } = useApp();
  const [viewMode, setViewMode] = useState('board'); // 'board' | 'list'
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [showRevisionModal, setShowRevisionModal] = useState(null);
  const [revisionNotes, setRevisionNotes] = useState('');

  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
                          t.description.toLowerCase().includes(filterQuery.toLowerCase());
    const matchesPriority = selectedPriority === 'all' || t.priority.toLowerCase() === selectedPriority.toLowerCase();
    return matchesSearch && matchesPriority;
  });

  const columns = [
    { title: 'To Do', status: TASK_STATUS.TODO, color: 'var(--outline-variant)' },
    { title: 'Assigned', status: TASK_STATUS.ASSIGNED, color: 'var(--secondary)' },
    { title: 'In Progress', status: TASK_STATUS.IN_PROGRESS, color: 'var(--primary)' },
    { title: 'Under Review', status: TASK_STATUS.UNDER_REVIEW, color: 'var(--tertiary)' },
    { title: 'Completed', status: TASK_STATUS.COMPLETED, color: 'var(--success, #10b981)' },
  ];

  const handleApprove = (taskId) => {
    approveTask(taskId);
  };

  const handleRequestRevision = () => {
    if (showRevisionModal) {
      requestRevision(showRevisionModal, revisionNotes);
      setShowRevisionModal(null);
      setRevisionNotes('');
    }
  };

  return (
    <div className="tasks-page">
      {/* Header Bar */}
      <div className="tasks-header">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 32, lineHeight: '40px' }}>Tasks</h1>
          <p className="text-body-lg" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Manage, assign, and track team progress across workflows.
          </p>
        </div>

        <div className="tasks-header-actions">
          <div className="view-toggle">
            <button
              className={`toggle-btn ${viewMode === 'board' ? 'active' : ''}`}
              onClick={() => setViewMode('board')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>view_kanban</span>
              Board
            </button>
            <button
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>table_rows</span>
              List
            </button>
          </div>

          <Link to="/manager/tasks/new" className="btn btn-primary">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            New Task
          </Link>
        </div>
      </div>

      {/* Control Bar */}
      <div className="tasks-controls">
        <div className="search-bar">
          <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--on-surface-variant)' }}>search</span>
          <input
            type="text"
            placeholder="Search tasks, IDs, or assignees..."
            value={filterQuery}
            onChange={e => setFilterQuery(e.target.value)}
          />
        </div>

        <div className="filter-pill-group">
          <button className="pill-btn">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>filter_list</span>
            Filter
          </button>

          <select
            className="select-field pill-select"
            value={selectedPriority}
            onChange={e => setSelectedPriority(e.target.value)}
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
        </div>

        <div className="assignee-avatars">
          {employees.slice(0, 3).map((emp, i) => (
            <img
              key={emp.id}
              src={emp.avatar}
              alt={emp.name}
              className="avatar-stacked"
              style={{ zIndex: 3 - i, marginLeft: i > 0 ? -12 : 0 }}
              title={emp.name}
            />
          ))}
          <div className="avatar-stacked avatar-more">+{Math.max(0, employees.length - 3)}</div>
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === 'board' ? (
        <div className="kanban-board hide-scrollbar">
          {columns.map(col => {
            const colTasks = filteredTasks.filter(t => t.status === col.status);

            return (
              <div key={col.status} className="kanban-column" style={{ borderTop: `3px solid ${col.color}` }}>
                <div className="column-header">
                  <h2 className="text-headline-md" style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    {col.title}
                    <span className="column-count">{colTasks.length}</span>
                  </h2>
                  <button className="icon-btn">
                    <span className="material-symbols-outlined" style={{ fontSize: 20 }}>more_horiz</span>
                  </button>
                </div>

                <div className="column-cards">
                  {colTasks.map(task => {
                    const assignee = employees.find(e => e.id === task.assignedTo);
                    const risk = calculateRiskLevel(task);

                    return (
                      <div key={task.id} className="kanban-card card">
                        <div className="card-top">
                          <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
                          {task.aiAssignment?.auto && (
                            <span className="ai-sparkle-icon" title="AI Assigned">
                              <span className="material-symbols-outlined" style={{ fontSize: 14, color: 'var(--tertiary)' }}>auto_awesome</span>
                            </span>
                          )}
                          {task.taskType === 'Team' && (
                            <span className="badge badge-low" style={{ fontSize: 10 }}>
                              <span className="material-symbols-outlined" style={{ fontSize: 12 }}>groups</span> Team
                            </span>
                          )}
                        </div>

                        <Link to={`/manager/tasks/${task.id}`} className="card-title text-body-md" style={{ fontWeight: 600, color: 'var(--on-surface)' }}>
                          {task.title}
                        </Link>
                        <p className="card-desc text-caption line-clamp-2" style={{ color: 'var(--on-surface-variant)' }}>
                          {task.description}
                        </p>

                        {/* Progress Bar */}
                        {task.progress > 0 && (
                          <div className="card-progress">
                            <div className="progress-bar">
                              <div className="progress-bar-fill ai" style={{ width: `${task.progress}%` }} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                              <span className="text-caption" style={{ color: 'var(--primary)' }}>{task.progress}% Complete</span>
                              {risk === 'High' && (
                                <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--error)' }} title="High Risk">warning</span>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Manager Actions for Under Review tasks */}
                        {task.status === TASK_STATUS.UNDER_REVIEW && (
                          <div className="kanban-card-actions">
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--success)', flex: 1 }} onClick={(e) => { e.stopPropagation(); handleApprove(task.id); }}>
                              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check_circle</span> Approve
                            </button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--warning)', flex: 1 }} onClick={(e) => { e.stopPropagation(); setShowRevisionModal(task.id); }}>
                              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit_note</span> Revise
                            </button>
                          </div>
                        )}

                        {/* Card Footer */}
                        <div className="card-footer">
                          <div className="card-meta">
                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>calendar_today</span>
                            <span className="text-caption">{task.deadline ? new Date(task.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'No due date'}</span>
                          </div>

                          {assignee ? (
                            <img src={assignee.avatar} alt={assignee.name} className="user-avatar-sm" title={assignee.name} />
                          ) : task.teamMembers ? (
                            <div style={{ display: 'flex' }}>
                              {task.teamMembers.slice(0, 3).map((m, i) => {
                                const emp = employees.find(e => e.id === m.employeeId);
                                return emp ? <img key={m.employeeId} src={emp.avatar} alt="" className="user-avatar-sm" style={{ marginLeft: i > 0 ? -8 : 0, width: 24, height: 24 }} /> : null;
                              })}
                            </div>
                          ) : (
                            <Link to={`/manager/ai-assignment/${task.id}`} className="assign-btn text-caption" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                              Assign →
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {colTasks.length === 0 && (
                    <div className="empty-column-state">
                      <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>No tasks</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="tasks-list-container card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task Title</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>Deadline</th>
                <th>Progress</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map(task => {
                const assignee = employees.find(e => e.id === task.assignedTo);
                return (
                  <tr key={task.id}>
                    <td>
                      <Link to={`/manager/tasks/${task.id}`} style={{ fontWeight: 600, color: 'var(--on-surface)' }}>
                        {task.title}
                      </Link>
                    </td>
                    <td><span className="text-body-sm">{task.department}</span></td>
                    <td><span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span></td>
                    <td><span className="text-caption">{task.status}</span></td>
                    <td>
                      {assignee ? (
                        <div className="user-pill">
                          <img src={assignee.avatar} alt={assignee.name} className="user-avatar-sm" />
                          <span className="text-body-sm">{assignee.name}</span>
                        </div>
                      ) : task.teamMembers ? (
                        <span className="text-caption" style={{ color: 'var(--primary)' }}>Team ({task.teamMembers.length})</span>
                      ) : (
                        <span className="text-caption" style={{ color: 'var(--outline)' }}>Unassigned</span>
                      )}
                    </td>
                    <td><span className="text-caption">{task.deadline || 'N/A'}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ width: 80 }}>
                          <div className="progress-bar-fill" style={{ width: `${task.progress}%` }} />
                        </div>
                        <span className="text-caption">{task.progress}%</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <Link to={`/manager/tasks/${task.id}`} className="btn btn-ghost btn-sm">View</Link>
                        {task.status === TASK_STATUS.UNDER_REVIEW && (
                          <>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--success)' }} onClick={() => handleApprove(task.id)}>Approve</button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--warning)' }} onClick={() => setShowRevisionModal(task.id)}>Revise</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Revision Modal */}
      {showRevisionModal && (
        <div className="overlay" onClick={() => setShowRevisionModal(null)}>
          <div className="sim-modal card animate-scale-in" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h3 className="text-headline-md">Request Revision</h3>
              <button className="icon-btn" onClick={() => setShowRevisionModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="input-group" style={{ marginBottom: 16 }}>
              <label className="input-label">Revision Notes (optional)</label>
              <textarea className="input-field" rows={3} placeholder="Describe what changes are needed..." value={revisionNotes} onChange={e => setRevisionNotes(e.target.value)} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowRevisionModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRequestRevision}>Send Back for Revision</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
