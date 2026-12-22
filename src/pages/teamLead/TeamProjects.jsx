import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { Avatar, ProgressBar, PriorityBadge, EmptyState } from '../../components/ui/FlatUI';
import './TeamProjects.css';

export default function TeamProjects() {
  const { user } = useAuth();
  const { projects, tasks, employees, teams } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5';
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];

  const teamProjects = projects.filter(
    p =>
      p.teamId === currentTeam?.id ||
      p.assignedTeamId === currentTeam?.id ||
      p.teamLeadId === currentEmpId ||
      (p.members && p.members.some(mId => currentTeam?.members?.includes(mId)))
  );

  const [selectedProject, setSelectedProject] = useState(null);

  const getProjectTasks = (project) =>
    tasks.filter(t => project.taskIds?.includes(t.id) || t.assignedProject === project.id);

  return (
    <div className="team-projects-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Projects — {currentTeam?.name || 'Frontend Team'}</h1>
          <p className="page-header-subtitle">Track active projects and task progress assigned to your team.</p>
        </div>
      </div>

      {teamProjects.length === 0 ? (
        <EmptyState icon="folder_off" title="No projects assigned" description="Assigned projects will appear here." />
      ) : (
        <div className="projects-grid">
          {teamProjects.map(proj => {
            const projTasks = getProjectTasks(proj);
            const computedProgress = projTasks.length > 0
              ? Math.round(projTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / projTasks.length)
              : proj.progress || 0;
            const completedCount = projTasks.filter(t => t.status === TASK_STATUS.COMPLETED).length;
            const inProgressCount = projTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS).length;
            const pendingCount = projTasks.length - completedCount - inProgressCount;
            const projMembers = employees.filter(e => proj.members?.includes(e.id) || currentTeam?.members?.includes(e.id));

            return (
              <div key={proj.id} className="card project-card" onClick={() => setSelectedProject(proj)}>
                <div className="project-card-top">
                  <div>
                    <h2 className="section-heading">{proj.name}</h2>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{proj.description}</p>
                  </div>
                  <span className="badge badge-primary">{proj.status}</span>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Overall Progress</span>
                    <strong>{computedProgress}%</strong>
                  </div>
                  <ProgressBar value={computedProgress} showLabel={false} small />
                </div>

                <div className="project-tasks-breakdown">
                  <div className="breakdown-pill"><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total</span><strong>{projTasks.length}</strong></div>
                  <div className="breakdown-pill"><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Done</span><strong style={{ color: 'var(--success)' }}>{completedCount}</strong></div>
                  <div className="breakdown-pill"><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Active</span><strong style={{ color: 'var(--primary)' }}>{inProgressCount}</strong></div>
                  <div className="breakdown-pill"><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Pending</span><strong style={{ color: 'var(--warning)' }}>{pendingCount}</strong></div>
                </div>

                <div className="project-card-footer">
                  <span>Deadline: {proj.deadline || 'TBD'}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {projMembers.slice(0, 4).map(emp => (
                      <Avatar key={emp.id} src={emp.avatar} name={emp.name} size="sm" />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedProject && (
        <div className="overlay" onClick={() => setSelectedProject(null)}>
          <div className="modal-card modal-card-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="section-heading">{selectedProject.name}</h2>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{selectedProject.description}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedProject(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {getProjectTasks(selectedProject).map(t => {
                const emp = employees.find(e => e.id === t.assignedTo);
                return (
                  <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 10, border: '1px solid var(--border-default)', borderRadius: 6 }}>
                    <div>
                      <Link to={`/tasks/${t.id}`} style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{t.title}</Link>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {emp ? emp.name : 'Unassigned'} · Due {t.deadline || 'TBD'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <PriorityBadge priority={t.priority} />
                      <strong style={{ fontSize: 12 }}>{t.progress}%</strong>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedProject(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
