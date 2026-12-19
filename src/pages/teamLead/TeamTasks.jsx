import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { formatDuration } from '../../utils/aiEngine';
import './TeamTasks.css';

export default function TeamTasks() {
  const { user } = useAuth();
  const { tasks, employees, teams, projects } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5'; // Default Zara Malik
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];
  const teamMembers = employees.filter(e => currentTeam?.members?.includes(e.id));

  // Team tasks
  const teamTasks = tasks.filter(t => 
    currentTeam?.members?.includes(t.assignedTo) ||
    t.teamLeadId === currentEmpId ||
    (t.teamMembers && t.teamMembers.some(m => currentTeam?.members?.includes(m.employeeId)))
  );

  // Filters & Views
  const [viewMode, setViewMode] = useState('byMember'); // 'board' | 'list' | 'byMember'
  const [filterMember, setFilterMember] = useState('all');
  const [filterProject, setFilterProject] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTasks = teamTasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || t.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMember = filterMember === 'all' || t.assignedTo === filterMember;
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || t.priority.toLowerCase() === filterPriority.toLowerCase();
    const matchesProject = filterProject === 'all' || t.assignedProject === filterProject || projects.find(p => p.id === filterProject)?.taskIds?.includes(t.id);
    return matchesSearch && matchesMember && matchesStatus && matchesPriority && matchesProject;
  });

  const columns = [
    { title: 'To Do', status: TASK_STATUS.TODO, color: 'var(--outline-variant)' },
    { title: 'Assigned', status: TASK_STATUS.ASSIGNED, color: 'var(--secondary)' },
    { title: 'In Progress', status: TASK_STATUS.IN_PROGRESS, color: 'var(--primary)' },
    { title: 'Under Review', status: TASK_STATUS.UNDER_REVIEW, color: 'var(--tertiary)' },
    { title: 'Completed', status: TASK_STATUS.COMPLETED, color: 'var(--success)' },
  ];

  return (
    <div className="team-tasks-page">
      {/* Header */}
      <div className="tasks-header">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28, lineHeight: '36px' }}>
            Team Tasks — {currentTeam?.name}
          </h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Monitor assignments, work progress, and active workloads across all team members.
          </p>
        </div>

        {/* View Switcher */}
        <div className="tasks-header-actions">
          <div className="view-toggle">
            <button className={`toggle-btn ${viewMode === 'byMember' ? 'active' : ''}`} onClick={() => setViewMode('byMember')}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>badge</span> By Team Member
            </button>
            <button className={`toggle-btn ${viewMode === 'board' ? 'active' : ''}`} onClick={() => setViewMode('board')}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>view_kanban</span> Board
            </button>
            <button className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>table_rows</span> List
            </button>
          </div>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="tasks-controls">
        <div className="search-bar">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>search</span>
          <input type="text" placeholder="Search tasks..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>

        <select className="select-field pill-select" value={filterMember} onChange={e => setFilterMember(e.target.value)}>
          <option value="all">All Team Members</option>
          {teamMembers.map(m => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>

        <select className="select-field pill-select" value={filterProject} onChange={e => setFilterProject(e.target.value)}>
          <option value="all">All Projects</option>
          {projects.filter(p => p.teamId === currentTeam?.id).map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        <select className="select-field pill-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          {Object.values(TASK_STATUS).map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select className="select-field pill-select" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
          <option value="all">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>
      </div>

      {/* ─── 1. BY TEAM MEMBER VIEW ─── */}
      {viewMode === 'byMember' && (
        <div className="by-member-container animate-fade-in">
          {teamMembers.map(member => {
            const memberTasks = filteredTasks.filter(t => t.assignedTo === member.id);
            if (filterMember !== 'all' && filterMember !== member.id) return null;

            return (
              <div key={member.id} className="member-tasks-group card">
                {/* Member Header */}
                <div className="member-group-header">
                  <div className="member-info">
                    <img src={member.avatar} alt={member.name} className="user-avatar-lg" />
                    <div>
                      <div className="text-body-lg" style={{ fontWeight: 700 }}>{member.name}</div>
                      <div className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>{member.title}</div>
                    </div>
                  </div>
                  <div className="member-workload-badge">
                    <span className="text-caption">Current Workload</span>
                    <span className="text-body-md" style={{ fontWeight: 700, color: member.workload > 80 ? 'var(--error)' : 'var(--primary)' }}>
                      {member.workload}% ({memberTasks.length} tasks)
                    </span>
                  </div>
                </div>

                {/* Member Task Cards */}
                <div className="member-tasks-grid">
                  {memberTasks.map(t => (
                    <div key={t.id} className="member-task-card card">
                      <div className="card-top">
                        <span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span>
                        <span className={`badge badge-${t.status === TASK_STATUS.IN_PROGRESS ? 'primary' : t.status === TASK_STATUS.COMPLETED ? 'success' : 'medium'}`} style={{ fontSize: 10 }}>
                          {t.status}
                        </span>
                      </div>

                      <div className="text-body-md" style={{ fontWeight: 600, marginTop: 8 }}>{t.title}</div>
                      <p className="text-caption line-clamp-2" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>{t.description}</p>

                      {/* Progress Bar */}
                      <div className="card-progress" style={{ marginTop: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Progress</span>
                          <span className="text-caption" style={{ fontWeight: 600 }}>{t.progress}%</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-bar-fill ai" style={{ width: `${t.progress}%` }} />
                        </div>
                      </div>

                      {/* Footer Stats */}
                      <div className="member-task-footer" style={{ marginTop: 12 }}>
                        <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>
                          Time Worked: <strong style={{ fontFamily: "'JetBrains Mono', monospace" }}>{formatDuration(t.timeTracking?.totalWorkedMs || 0)}</strong>
                        </div>
                        <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>
                          Est: <strong>{t.estimatedHours}h</strong> • Due: <strong>{t.deadline ? new Date(t.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'}</strong>
                        </div>
                      </div>
                    </div>
                  ))}

                  {memberTasks.length === 0 && (
                    <div className="empty-member-tasks">
                      <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>No active tasks assigned</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 2. BOARD VIEW ─── */}
      {viewMode === 'board' && (
        <div className="kanban-board hide-scrollbar animate-fade-in">
          {columns.map(col => {
            const colTasks = filteredTasks.filter(t => t.status === col.status);
            return (
              <div key={col.status} className="kanban-column" style={{ borderTop: `3px solid ${col.color}` }}>
                <div className="column-header">
                  <h2 className="text-headline-md" style={{ fontSize: 16 }}>{col.title} <span className="column-count">{colTasks.length}</span></h2>
                </div>
                <div className="column-cards">
                  {colTasks.map(t => {
                    const assignee = employees.find(e => e.id === t.assignedTo);
                    return (
                      <div key={t.id} className="kanban-card card">
                        <div className="card-top">
                          <span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span>
                        </div>
                        <div className="text-body-md" style={{ fontWeight: 600, marginTop: 4 }}>{t.title}</div>
                        <p className="text-caption line-clamp-2" style={{ color: 'var(--on-surface-variant)' }}>{t.description}</p>
                        <div className="card-footer" style={{ marginTop: 12 }}>
                          {assignee && (
                            <div className="user-pill">
                              <img src={assignee.avatar} alt="" className="user-avatar-sm" />
                              <span className="text-caption">{assignee.name.split(' ')[0]}</span>
                            </div>
                          )}
                          <span className="text-caption">{t.progress}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 3. LIST VIEW ─── */}
      {viewMode === 'list' && (
        <div className="tasks-list-container card animate-fade-in">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task Title</th>
                <th>Assigned To</th>
                <th>Role</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Progress</th>
                <th>Time Spent / Est</th>
                <th>Deadline</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map(t => {
                const emp = employees.find(e => e.id === t.assignedTo);
                return (
                  <tr key={t.id}>
                    <td><div style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{t.title}</div></td>
                    <td>
                      {emp ? (
                        <div className="user-pill">
                          <img src={emp.avatar} alt="" className="user-avatar-sm" />
                          <span className="text-body-sm">{emp.name}</span>
                        </div>
                      ) : <span className="text-caption" style={{ color: 'var(--outline)' }}>Unassigned</span>}
                    </td>
                    <td><span className="text-caption">{emp?.title || 'N/A'}</span></td>
                    <td><span className="text-caption">{t.status}</span></td>
                    <td><span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar" style={{ width: 60 }}><div className="progress-bar-fill" style={{ width: `${t.progress}%` }} /></div>
                        <span className="text-caption">{t.progress}%</span>
                      </div>
                    </td>
                    <td>
                      <span className="text-caption" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                        {formatDuration(t.timeTracking?.totalWorkedMs || 0)} / {t.estimatedHours}h
                      </span>
                    </td>
                    <td><span className="text-caption">{t.deadline || 'N/A'}</span></td>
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
