import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { formatDuration } from '../../utils/aiEngine';
import { Avatar, PriorityBadge, StatusBadge, ProgressBar } from '../../components/ui/FlatUI';
import './TeamTasks.css';

export default function TeamTasks() {
  const { user } = useAuth();
  const { tasks, employees, teams, projects } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5';
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];
  const teamMembers = employees.filter(e => currentTeam?.members?.includes(e.id));

  const teamTasks = tasks.filter(
    t =>
      currentTeam?.members?.includes(t.assignedTo) ||
      t.teamLeadId === currentEmpId ||
      (t.teamMembers && t.teamMembers.some(m => currentTeam?.members?.includes(m.employeeId)))
  );

  const [viewMode, setViewMode] = useState('byMember');
  const [filterMember, setFilterMember] = useState('all');
  const [filterProject, setFilterProject] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTasks = teamTasks.filter(t => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q);
    const matchesMember = filterMember === 'all' || t.assignedTo === filterMember;
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || t.priority.toLowerCase() === filterPriority.toLowerCase();
    const matchesProject = filterProject === 'all' || t.assignedProject === filterProject || projects.find(p => p.id === filterProject)?.taskIds?.includes(t.id);
    return matchesSearch && matchesMember && matchesStatus && matchesPriority && matchesProject;
  });

  const columns = [
    { key: 'todo', title: 'To Do', accent: 'var(--text-muted)', items: filteredTasks.filter(t => t.status === TASK_STATUS.TODO || t.status === TASK_STATUS.ASSIGNED) },
    { key: 'in_progress', title: 'In Progress', accent: 'var(--primary)', items: filteredTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS || t.status === TASK_STATUS.UNDER_REVIEW) },
    { key: 'blocked', title: 'Blocked', accent: 'var(--danger)', items: filteredTasks.filter(t => t.status === TASK_STATUS.BLOCKED) },
    { key: 'completed', title: 'Completed', accent: 'var(--success)', items: filteredTasks.filter(t => t.status === TASK_STATUS.COMPLETED) },
  ];

  return (
    <div className="team-tasks-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Tasks — {currentTeam?.name}</h1>
          <p className="page-header-subtitle">Monitor assignments, progress, and logged effort across your team.</p>
        </div>
        <div className="view-toggle">
          <button type="button" className={`toggle-btn ${viewMode === 'byMember' ? 'active' : ''}`} onClick={() => setViewMode('byMember')}>By Member</button>
          <button type="button" className={`toggle-btn ${viewMode === 'board' ? 'active' : ''}`} onClick={() => setViewMode('board')}>Board</button>
          <button type="button" className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}>List</button>
        </div>
      </div>

      <div className="tasks-toolbar">
        <div className="search-box">
          <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--text-muted)' }}>search</span>
          <input type="text" placeholder="Search tasks..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>
        <select className="select-field" value={filterMember} onChange={e => setFilterMember(e.target.value)}>
          <option value="all">All Members</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="select-field" value={filterProject} onChange={e => setFilterProject(e.target.value)}>
          <option value="all">All Projects</option>
          {projects.filter(p => p.teamId === currentTeam?.id).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="select-field" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          {Object.values(TASK_STATUS).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="select-field" value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
          <option value="all">All Priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {viewMode === 'byMember' && (
        <div className="by-member-container">
          {teamMembers.map(member => {
            if (filterMember !== 'all' && filterMember !== member.id) return null;
            const memberTasks = filteredTasks.filter(t => t.assignedTo === member.id);
            return (
              <div key={member.id} className="card">
                <div className="member-group-header">
                  <div className="user-pill">
                    <Avatar src={member.avatar} name={member.name} size="lg" />
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 600 }}>{member.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{member.title}</div>
                    </div>
                  </div>
                  <span className={`badge ${member.workload > 80 ? 'badge-danger' : member.workload >= 50 ? 'badge-warning' : 'badge-success'}`}>
                    Workload: {member.workload}% ({memberTasks.length} tasks)
                  </span>
                </div>

                <div className="member-tasks-grid">
                  {memberTasks.map(t => (
                    <div key={t.id} className="member-task-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <PriorityBadge priority={t.priority} />
                        <StatusBadge status={t.status} />
                      </div>
                      <Link to={`/tasks/${t.id}`} style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{t.title}</Link>
                      <ProgressBar value={t.progress} small />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
                        <span>Logged: {formatDuration(t.timeTracking?.totalWorkedMs || 0)}</span>
                        <span>Due: {t.deadline || 'TBD'}</span>
                      </div>
                    </div>
                  ))}
                  {memberTasks.length === 0 && (
                    <div className="kanban-empty">No matching tasks assigned.</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'board' && (
        <div className="kanban-board-4">
          {columns.map(col => (
            <div key={col.key} className="kanban-column">
              <div className="kanban-col-header" style={{ borderTop: `3px solid ${col.accent}` }}>
                <span className="kanban-col-title">{col.title}</span>
                <span className="kanban-count">{col.items.length}</span>
              </div>
              <div className="kanban-cards">
                {col.items.map(t => {
                  const assignee = employees.find(e => e.id === t.assignedTo);
                  return (
                    <div key={t.id} className="kanban-card">
                      <PriorityBadge priority={t.priority} />
                      <Link to={`/tasks/${t.id}`} className="kanban-card-title">{t.title}</Link>
                      <ProgressBar value={t.progress} small />
                      <div className="kanban-card-footer">
                        <span>{t.deadline || 'TBD'}</span>
                        {assignee && <Avatar src={assignee.avatar} name={assignee.name} size="sm" />}
                      </div>
                    </div>
                  );
                })}
                {col.items.length === 0 && <div className="kanban-empty">No tasks.</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Task Title</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Priority</th>
                <th style={{ minWidth: 120 }}>Progress</th>
                <th>Time / Est</th>
                <th>Deadline</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map(t => {
                const emp = employees.find(e => e.id === t.assignedTo);
                return (
                  <tr key={t.id}>
                    <td><Link to={`/tasks/${t.id}`} style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t.title}</Link></td>
                    <td>{emp ? emp.name : 'Unassigned'}</td>
                    <td><StatusBadge status={t.status} /></td>
                    <td><PriorityBadge priority={t.priority} /></td>
                    <td><ProgressBar value={t.progress} small /></td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>{formatDuration(t.timeTracking?.totalWorkedMs || 0)} / {t.estimatedHours}h</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>{t.deadline || 'TBD'}</td>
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
