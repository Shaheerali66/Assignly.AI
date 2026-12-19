import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import './TeamProjects.css';

export default function TeamProjects() {
  const { user } = useAuth();
  const { projects, tasks, employees, teams, calculateProjectProgress } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5'; // Default to Zara Malik (e5)
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];

  // FILTER: Show ONLY projects assigned to current team
  const teamProjects = projects.filter(p => 
    p.teamId === currentTeam?.id || 
    p.assignedTeamId === currentTeam?.id ||
    p.teamLeadId === currentEmpId ||
    (p.members && p.members.some(mId => currentTeam?.members?.includes(mId)))
  );

  const [selectedProject, setSelectedProject] = useState(null);

  const getProjectTasks = (project) => {
    return tasks.filter(t => 
      project.taskIds?.includes(t.id) ||
      t.assignedProject === project.id ||
      (currentTeam?.members?.includes(t.assignedTo) && t.title.toLowerCase().includes(project.name.split(' ')[0].toLowerCase()))
    );
  };

  return (
    <div className="team-projects-page">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28, lineHeight: '36px' }}>
            Team Projects — {currentTeam?.name || 'Frontend Team'}
          </h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Monitor projects specifically assigned to your team and track completion velocity.
          </p>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="projects-grid">
        {teamProjects.map(proj => {
          const projTasks = getProjectTasks(proj);
          const computedProgress = projTasks.length > 0
            ? Math.round(projTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / projTasks.length)
            : (proj.progress || 0);

          const completedCount = projTasks.filter(t => t.status === TASK_STATUS.COMPLETED).length;
          const inProgressCount = projTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS).length;
          const pendingCount = projTasks.filter(t => t.status === TASK_STATUS.ASSIGNED || t.status === TASK_STATUS.TODO || t.status === TASK_STATUS.UNDER_REVIEW).length;
          const totalTasksCount = projTasks.length || (proj.taskIds?.length || 0);

          // Get project team members
          const projMembers = employees.filter(e => 
            proj.members?.includes(e.id) || currentTeam?.members?.includes(e.id)
          );

          return (
            <div key={proj.id} className="project-card card animate-fade-in" onClick={() => setSelectedProject(proj)}>
              <div className="project-card-top">
                <div>
                  <h2 className="text-headline-md" style={{ fontSize: 20 }}>{proj.name}</h2>
                  <p className="text-body-sm line-clamp-2" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
                    {proj.description}
                  </p>
                </div>
                <span className={`badge badge-${proj.status === 'In Progress' ? 'primary' : 'success'}`}>
                  {proj.status}
                </span>
              </div>

              {/* Progress Section */}
              <div className="project-progress-wrap" style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Overall Progress</span>
                  <span className="text-body-sm" style={{ fontWeight: 700, color: 'var(--primary)' }}>{computedProgress}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill ai" style={{ width: `${computedProgress}%` }} />
                </div>
              </div>

              {/* Tasks Breakdown */}
              <div className="project-tasks-breakdown" style={{ marginTop: 16 }}>
                <div className="breakdown-pill">
                  <span className="text-caption">Total Tasks</span>
                  <span className="text-body-sm" style={{ fontWeight: 700 }}>{totalTasksCount}</span>
                </div>
                <div className="breakdown-pill">
                  <span className="text-caption">Completed</span>
                  <span className="text-body-sm" style={{ fontWeight: 700, color: 'var(--success)' }}>{completedCount}</span>
                </div>
                <div className="breakdown-pill">
                  <span className="text-caption">In Progress</span>
                  <span className="text-body-sm" style={{ fontWeight: 700, color: 'var(--primary)' }}>{inProgressCount}</span>
                </div>
                <div className="breakdown-pill">
                  <span className="text-caption">Pending</span>
                  <span className="text-body-sm" style={{ fontWeight: 700, color: 'var(--warning)' }}>{pendingCount}</span>
                </div>
              </div>

              {/* Card Footer: Deadline & Team */}
              <div className="project-card-footer" style={{ marginTop: 20 }}>
                <div className="project-deadline text-caption">
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }}>event</span>
                  Deadline: {proj.deadline ? new Date(proj.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'N/A'}
                </div>

                <div className="project-team-roster">
                  {projMembers.slice(0, 4).map((emp, i) => (
                    <img
                      key={emp.id}
                      src={emp.avatar}
                      alt={emp.name}
                      className="user-avatar-sm"
                      style={{ marginLeft: i > 0 ? -8 : 0, border: '2px solid var(--surface)' }}
                      title={`${emp.name} (${emp.title})`}
                    />
                  ))}
                  {projMembers.length > 4 && (
                    <span className="avatar-more-sm">+{projMembers.length - 4}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {teamProjects.length === 0 && (
          <div style={{ textAlign: 'center', gridColumn: '1 / -1', padding: 64, color: 'var(--on-surface-variant)' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--outline)' }}>folder_off</span>
            <p className="text-body-md" style={{ marginTop: 12 }}>No projects currently assigned to this team.</p>
          </div>
        )}
      </div>

      {/* Project Details Modal */}
      {selectedProject && (
        <div className="overlay" onClick={() => setSelectedProject(null)}>
          <div className="project-modal card animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 className="text-headline-md">{selectedProject.name}</h2>
                <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{selectedProject.description}</span>
              </div>
              <button className="icon-btn" onClick={() => setSelectedProject(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="modal-section" style={{ marginTop: 16 }}>
              <h3 className="text-body-md" style={{ fontWeight: 600, marginBottom: 12 }}>Assigned Team Tasks</h3>
              <div className="modal-task-list">
                {getProjectTasks(selectedProject).map(t => {
                  const emp = employees.find(e => e.id === t.assignedTo);
                  return (
                    <div key={t.id} className="modal-task-item card">
                      <div>
                        <div className="text-body-sm" style={{ fontWeight: 600 }}>{t.title}</div>
                        <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>
                          Assigned to: {emp ? emp.name : 'Unassigned'} • Deadline: {t.deadline}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span>
                        <span className="text-caption" style={{ fontWeight: 600 }}>{t.progress}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="modal-actions" style={{ marginTop: 24 }}>
              <button className="btn btn-secondary" onClick={() => setSelectedProject(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
