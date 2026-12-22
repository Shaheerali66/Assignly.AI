import { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { calculateRiskLevel } from '../../utils/aiEngine';
import { ProgressBar, PriorityBadge } from '../../components/ui/FlatUI';
import './TeamAIInsights.css';

export default function TeamAIInsights() {
  const { user } = useAuth();
  const { projects, tasks, employees, teams } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5';
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];
  const teamMembers = employees.filter(e => currentTeam?.members?.includes(e.id));

  const teamProjects = projects.filter(
    p => p.teamId === currentTeam?.id || p.assignedTeamId === currentTeam?.id || p.teamLeadId === currentEmpId
  );

  const [selectedProjectId, setSelectedProjectId] = useState(teamProjects[0]?.id || 'all');

  const selectedProject = useMemo(() => {
    if (selectedProjectId === 'all') return null;
    return teamProjects.find(p => p.id === selectedProjectId) || teamProjects[0];
  }, [selectedProjectId, teamProjects]);

  const projectTasks = useMemo(() => {
    if (selectedProject) {
      return tasks.filter(t => selectedProject.taskIds?.includes(t.id) || t.assignedProject === selectedProject.id);
    }
    return tasks.filter(t => currentTeam?.members?.includes(t.assignedTo));
  }, [selectedProject, tasks, currentTeam]);

  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter(t => t.status === TASK_STATUS.COMPLETED).length;
  const inProgressTasks = projectTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS).length;
  const assignedTasks = projectTasks.filter(t => t.status === TASK_STATUS.ASSIGNED || t.status === TASK_STATUS.TODO || t.status === TASK_STATUS.UNDER_REVIEW).length;

  const overallProgress = totalTasks > 0
    ? Math.round(projectTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / totalTasks)
    : selectedProject?.progress || 0;

  const totalEstHours = projectTasks.reduce((sum, t) => sum + (t.estimatedHours || 8), 0);
  const remainingHours = Math.max(0, Math.round(totalEstHours * ((100 - overallProgress) / 100)));

  const deadlineDate = selectedProject?.deadline ? new Date(selectedProject.deadline) : new Date(Date.now() + 14 * 86400000);
  const daysRemaining = Math.max(0, Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24)));

  const healthScore = Math.min(98, Math.max(40, Math.round((overallProgress * 0.4) + (85 * 0.6))));

  const highLoad = teamMembers.reduce((prev, curr) => (curr.workload > (prev?.workload || 0) ? curr : prev), null);
  const availMember = teamMembers.find(m => m.workload < 50 && m.id !== highLoad?.id);
  const highRiskCount = projectTasks.filter(t => calculateRiskLevel(t) === 'High').length;

  const analyses = [
    highLoad && highLoad.workload >= 70
      ? { type: 'warning', text: `${highLoad.name} carries the highest workload in the team (${highLoad.workload}%).` }
      : { type: 'positive', text: 'Workload distribution is currently within healthy bounds across team members.' },
    availMember
      ? { type: 'positive', text: `${availMember.name} has capacity available (${availMember.workload}% workload) to support pending tasks.` }
      : null,
    highRiskCount > 0
      ? { type: 'warning', text: `${highRiskCount} task(s) are approaching deadlines and flagged as high risk.` }
      : { type: 'positive', text: 'No high-risk deadline alerts detected in this selection.' },
  ].filter(Boolean);

  const recommendations = [
    highLoad && availMember && {
      title: 'Balance Team Workload',
      priority: 'High',
      desc: `Consider shifting one task from ${highLoad.name} (${highLoad.workload}%) to ${availMember.name} (${availMember.workload}%).`,
    },
    {
      title: 'Review Pending Submissions',
      priority: 'Medium',
      desc: 'Approve or send revision notes on tasks waiting under review to unblock dependent work.',
    },
    {
      title: 'Check Scarce Skills',
      priority: 'Low',
      desc: 'Pair junior team members on specialist tasks to reduce single-owner bottlenecks.',
    },
  ].filter(Boolean);

  return (
    <div className="team-ai-insights-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Team AI Insights</h1>
          <p className="page-header-subtitle">Heuristic health snapshot, capacity observations, and suggested balancing actions.</p>
        </div>
        <select
          className="select-field"
          style={{ width: 250 }}
          value={selectedProjectId}
          onChange={e => setSelectedProjectId(e.target.value)}
        >
          <option value="all">All Team Projects</option>
          {teamProjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      <div className="card-ai" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <span className="badge badge-primary">Illustrative Health Score</span>
            <h2 className="section-heading" style={{ marginTop: 6 }}>{selectedProject ? selectedProject.name : 'Overall Team Workspace'}</h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--primary)', lineHeight: 1 }}>{healthScore}%</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Heuristic Index</div>
          </div>
        </div>

        <div className="health-metrics-grid">
          <div className="metric-box">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Overall Progress</span>
            <strong style={{ fontSize: 20 }}>{overallProgress}%</strong>
            <ProgressBar value={overallProgress} showLabel={false} small />
          </div>
          <div className="metric-box">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Completed</span>
            <strong style={{ fontSize: 20, color: 'var(--success)' }}>{completedTasks} / {totalTasks}</strong>
          </div>
          <div className="metric-box">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>In Progress</span>
            <strong style={{ fontSize: 20, color: 'var(--primary)' }}>{inProgressTasks}</strong>
          </div>
          <div className="metric-box">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Assigned / Pending</span>
            <strong style={{ fontSize: 20, color: 'var(--warning)' }}>{assignedTasks}</strong>
          </div>
          <div className="metric-box">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Est. Remaining</span>
            <strong style={{ fontSize: 20 }}>{remainingHours}h</strong>
          </div>
          <div className="metric-box">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Days to Deadline</span>
            <strong style={{ fontSize: 20, color: daysRemaining <= 3 ? 'var(--danger)' : 'var(--text-primary)' }}>{daysRemaining}</strong>
          </div>
        </div>
      </div>

      <div className="insights-main-grid">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="section-heading">Analysis Observations</h2>
          {analyses.map((item, idx) => (
            <div key={idx} className="analysis-statement-item">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: 18, color: item.type === 'positive' ? 'var(--success)' : 'var(--warning)' }}
              >
                {item.type === 'positive' ? 'check_circle' : 'warning'}
              </span>
              <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{item.text}</span>
            </div>
          ))}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="section-heading">Recommended Actions</h2>
          {recommendations.map(rec => (
            <div key={rec.title} className="rec-card">
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>{rec.title}</strong>
                  <PriorityBadge priority={rec.priority} />
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{rec.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
