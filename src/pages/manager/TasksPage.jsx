import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { calculateRiskLevel } from '../../utils/aiEngine';
import { exportTasksToCsv } from '../../utils/exportCsv';
import { TASK_STATUS, ROLES, USER_EMPLOYEE_MAP } from '../../types/constants';
import { Avatar, PriorityBadge, StatusBadge, ProgressBar, EmptyState } from '../../components/ui/FlatUI';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import DeleteTaskModal from '../../components/DeleteTaskModal';
import './TasksPage.css';

const PAGE_SIZE = 8;

export default function TasksPage() {
  const { user } = useAuth();
  const { tasks, employees, projects, approveTask, requestRevision, deleteTask, dataLoading, dataError, refreshData } = useApp();
  const { showToast } = useToast();

  const isEmployee = user?.role === ROLES.EMPLOYEE;
  const canDelete = ['manager', 'admin'].includes(user?.role);
  const employeeId = user?.employeeId || USER_EMPLOYEE_MAP[user?.id] || null;
  const hasTeamMembers = (t) => Array.isArray(t.teamMembers) && t.teamMembers.length > 0;

  const [viewMode, setViewMode] = useState('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [revisionTaskId, setRevisionTaskId] = useState(null);
  const [revisionNotes, setRevisionNotes] = useState('');
  const [taskToDelete, setTaskToDelete] = useState(null);

  const scopedTasks = useMemo(() => {
    if (!isEmployee) return tasks;
    if (!employeeId) return [];
    return tasks.filter(
      t => t.assignedTo === employeeId || (t.teamMembers && t.teamMembers.some(m => m.employeeId === employeeId))
    );
  }, [tasks, isEmployee, employeeId]);

  const filteredTasks = useMemo(() => {
    return scopedTasks.filter(t => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q);
      const matchesPriority = priorityFilter === 'all' || t.priority.toLowerCase() === priorityFilter.toLowerCase();
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesAssignee =
        assigneeFilter === 'all' ||
        t.assignedTo === assigneeFilter ||
        (assigneeFilter === 'unassigned' && !t.assignedTo && !hasTeamMembers(t));
      const matchesProject =
        projectFilter === 'all' ||
        projects.find(p => p.id === projectFilter)?.taskIds?.includes(t.id) ||
        t.assignedProject === projectFilter;
      return matchesSearch && matchesPriority && matchesStatus && matchesAssignee && matchesProject;
    });
  }, [scopedTasks, searchQuery, priorityFilter, statusFilter, assigneeFilter, projectFilter, projects]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTasks = filteredTasks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // 4-Column Kanban Board per spec
  const boardColumns = [
    {
      key: 'todo',
      title: 'To Do',
      accent: 'var(--text-muted)',
      items: filteredTasks.filter(t => t.status === TASK_STATUS.TODO || t.status === TASK_STATUS.ASSIGNED),
    },
    {
      key: 'in_progress',
      title: 'In Progress',
      accent: 'var(--primary)',
      items: filteredTasks.filter(
        t => (t.status === TASK_STATUS.IN_PROGRESS || t.status === TASK_STATUS.UNDER_REVIEW) && calculateRiskLevel(t) !== 'High'
      ),
    },
    {
      key: 'at_risk',
      title: 'At Risk / Blocked',
      accent: 'var(--danger)',
      items: filteredTasks.filter(
        t => t.status === TASK_STATUS.BLOCKED || (t.status !== TASK_STATUS.COMPLETED && t.status !== TASK_STATUS.TODO && calculateRiskLevel(t) === 'High')
      ),
    },
    {
      key: 'completed',
      title: 'Completed',
      accent: 'var(--success)',
      items: filteredTasks.filter(t => t.status === TASK_STATUS.COMPLETED),
    },
  ];

  const handleApprove = (taskId) => {
    approveTask(taskId);
    showToast('Task approved and marked as Completed.', 'success');
  };

  const handleRequestRevision = () => {
    if (!revisionTaskId) return;
    requestRevision(revisionTaskId, revisionNotes);
    showToast('Revision request sent to assignee.', 'warning');
    setRevisionTaskId(null);
    setRevisionNotes('');
  };

  const handleConfirmDelete = async (taskId) => {
    await deleteTask(taskId);
    showToast('Task deleted successfully.', 'success');
  };

  const handleExportCsv = () => {
    if (filteredTasks.length === 0) {
      showToast('No filtered tasks to export.', 'warning');
      return;
    }
    exportTasksToCsv(filteredTasks, employees);
    showToast(`Exported ${filteredTasks.length} task${filteredTasks.length === 1 ? '' : 's'} to CSV.`, 'success');
  };

  return (
    <div className="tasks-page">
      <div className="tasks-header">
        <div>
          <h1 className="page-title">{isEmployee ? 'My Tasks' : 'Projects & Tasks'}</h1>
          <p className="page-header-subtitle">
            {isEmployee
              ? 'View assigned work, track progress, and open task details.'
              : 'Filter, manage, and review tasks across List View and Kanban Board View.'}
          </p>
        </div>

        <div className="tasks-header-actions">
          <div className="view-toggle" role="group" aria-label="View toggle">
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>table_rows</span>
              List View
            </button>
            <button
              type="button"
              className={`toggle-btn ${viewMode === 'board' ? 'active' : ''}`}
              onClick={() => setViewMode('board')}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>view_kanban</span>
              Board View
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCsv}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>download</span>
            Export CSV
          </button>

          {user?.role === ROLES.MANAGER && (
            <Link to="/manager/tasks/new" className="btn btn-primary">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
              New Task
            </Link>
          )}
        </div>
      </div>

      {dataLoading && <LoadingState message="Loading tasks..." />}
      {dataError && <ErrorState message={dataError} onRetry={refreshData} />}

      {/* Filter Toolbar */}
      <div className="tasks-toolbar">
        <div className="search-box">
          <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--text-muted)' }}>search</span>
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
          />
        </div>

        <select className="select-field" value={projectFilter} onChange={e => { setProjectFilter(e.target.value); setPage(1); }}>
          <option value="all">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>

        <select className="select-field" value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value); setPage(1); }}>
          <option value="all">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select className="select-field" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
          <option value="all">All Statuses</option>
          {Object.values(TASK_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {!isEmployee && (
          <select className="select-field" value={assigneeFilter} onChange={e => { setAssigneeFilter(e.target.value); setPage(1); }}>
            <option value="all">All Assignees</option>
            <option value="unassigned">Unassigned</option>
            {employees.filter(e => e.status !== 'deactivated').map(e => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* List View */}
      {viewMode === 'list' ? (
        filteredTasks.length === 0 ? (
          <EmptyState
            icon="assignment"
            title="No tasks match your filters"
            description="Try adjusting your search query or filter selections."
            actionLabel="Clear Filters"
            onAction={() => {
              setSearchQuery('');
              setProjectFilter('all');
              setPriorityFilter('all');
              setStatusFilter('all');
              setAssigneeFilter('all');
            }}
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Deadline</th>
                  <th style={{ minWidth: 130 }}>Progress</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedTasks.map(task => {
                  const assignee = employees.find(e => e.id === task.assignedTo);
                  const risk = calculateRiskLevel(task);
                  return (
                    <tr key={task.id}>
                      <td>
                        <Link to={`/tasks/${task.id}`} style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {task.title}
                        </Link>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{task.department} · {task.estimatedHours}h est.</div>
                      </td>
                      <td><PriorityBadge priority={task.priority} /></td>
                      <td><StatusBadge status={risk === 'High' && task.status !== 'Completed' ? 'At Risk' : task.status} /></td>
                      <td>
                        {assignee ? (
                          <div className="user-pill">
                            <Avatar src={assignee.avatar} name={assignee.name} size="sm" />
                            <span>{assignee.name}</span>

                            {dataLoading && <LoadingState message="Loading tasks..." />}
                            {dataError && <ErrorState message={dataError} onRetry={refreshData} />}
                          </div>
                        ) : hasTeamMembers(task) ? (
                          <span className="badge badge-info">Team ({task.teamMembers.length})</span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Unassigned</span>
                        )}
                      </td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>{task.deadline || '—'}</td>
                      <td><ProgressBar value={task.progress} tone={risk === 'High' && task.status !== 'Completed' ? 'danger' : 'primary'} small /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          <Link to={`/tasks/${task.id}`} className="btn btn-secondary btn-sm">View</Link>
                          {!isEmployee && (
                            <Link to={`/manager/recommendations/${task.id}`} className="btn btn-ghost btn-sm" style={{ color: 'var(--primary)' }}>
                              Match AI
                            </Link>
                          )}
                          {!isEmployee && task.status === TASK_STATUS.UNDER_REVIEW && (
                            <>
                              <button type="button" className="btn btn-success btn-sm" onClick={() => handleApprove(task.id)}>Approve</button>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRevisionTaskId(task.id)}>Revise</button>
                            </>
                          )}
                          {canDelete && (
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
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="pagination-bar">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filteredTasks.length)} of {filteredTasks.length} tasks
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage(Math.max(1, safePage - 1))}
                >
                  Previous
                </button>
                <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0 8px', fontSize: 12 }}>
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        /* 4-Column Kanban Board View */
        <div className="kanban-board-4">
          {boardColumns.map(col => (
            <div key={col.key} className="kanban-column">
              <div className="kanban-col-header" style={{ borderTop: `3px solid ${col.accent}` }}>
                <span className="kanban-col-title">{col.title}</span>
                <span className="kanban-count">{col.items.length}</span>
              </div>
              <div className="kanban-cards">
                {col.items.map(task => {
                  const assignee = employees.find(e => e.id === task.assignedTo);
                  return (
                    <div key={task.id} className="kanban-card">
                      <div className="kanban-card-top">
                        <PriorityBadge priority={task.priority} />
                        {task.taskType === 'Team' && <span className="badge badge-info">Team</span>}
                      </div>
                      <Link to={`/tasks/${task.id}`} className="kanban-card-title">{task.title}</Link>
                      <p className="line-clamp-2" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {task.description}
                      </p>
                      {task.requiredSkills?.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {task.requiredSkills.slice(0, 2).map(s => (
                            <span key={s} className="skill-chip">{s}</span>
                          ))}
                        </div>
                      )}
                      {task.progress > 0 && (
                        <ProgressBar value={task.progress} tone={col.key === 'at_risk' ? 'danger' : col.key === 'completed' ? 'success' : 'primary'} small />
                      )}
                      <div className="kanban-card-footer">
                        <span>{task.deadline || 'No deadline'}</span>
                        {assignee ? (
                          <Avatar src={assignee.avatar} name={assignee.name} size="sm" />
                        ) : !isEmployee ? (
                          <Link to={`/manager/recommendations/${task.id}`} style={{ color: 'var(--primary)', fontWeight: 500 }}>
                            Match AI →
                          </Link>
                        ) : (
                          <span>Unassigned</span>
                        )}
                      </div>
                      {canDelete && (
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            marginTop: 6,
                            paddingTop: 6,
                            borderTop: '1px solid var(--border-color, #e2e8f0)',
                          }}
                        >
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
                              padding: '3px 8px',
                              fontSize: 12,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>delete</span>
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {col.items.length === 0 && <div className="kanban-empty">No tasks in this column.</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Revision Modal */}
      {revisionTaskId && (
        <div className="overlay" onClick={() => setRevisionTaskId(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="section-heading">Request Revision</h3>
              <button type="button" className="icon-btn" onClick={() => setRevisionTaskId(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="input-group">
              <label className="input-label">Revision Notes (optional)</label>
              <textarea
                className="textarea-field"
                placeholder="Describe what updates are needed before approval..."
                value={revisionNotes}
                onChange={e => setRevisionNotes(e.target.value)}
              />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setRevisionTaskId(null)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={handleRequestRevision}>Send for Revision</button>
            </div>
          </div>
        </div>
      )}

      <DeleteTaskModal
        task={taskToDelete}
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}