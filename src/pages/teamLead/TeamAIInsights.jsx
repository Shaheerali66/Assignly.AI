import { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { TASK_STATUS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { calculateRiskLevel } from '../../utils/aiEngine';
import './TeamAIInsights.css';

export default function TeamAIInsights() {
  const { user } = useAuth();
  const { projects, tasks, employees, teams } = useApp();

  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5'; // Zara Malik
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];
  const teamMembers = employees.filter(e => currentTeam?.members?.includes(e.id));

  // Projects assigned to team
  const teamProjects = projects.filter(p => 
    p.teamId === currentTeam?.id || p.assignedTeamId === currentTeam?.id || p.teamLeadId === currentEmpId
  );

  const [selectedProjectId, setSelectedProjectId] = useState(teamProjects[0]?.id || 'all');

  const selectedProject = useMemo(() => {
    if (selectedProjectId === 'all') return null;
    return teamProjects.find(p => p.id === selectedProjectId) || teamProjects[0];
  }, [selectedProjectId, teamProjects]);

  // Tasks corresponding to selected project (or all team tasks if 'all')
  const projectTasks = useMemo(() => {
    if (selectedProject) {
      return tasks.filter(t => selectedProject.taskIds?.includes(t.id) || t.assignedProject === selectedProject.id);
    }
    return tasks.filter(t => currentTeam?.members?.includes(t.assignedTo));
  }, [selectedProject, tasks, currentTeam]);

  // Metrics calculations
  const totalTasks = projectTasks.length;
  const completedTasks = projectTasks.filter(t => t.status === TASK_STATUS.COMPLETED).length;
  const inProgressTasks = projectTasks.filter(t => t.status === TASK_STATUS.IN_PROGRESS).length;
  const assignedTasks = projectTasks.filter(t => t.status === TASK_STATUS.ASSIGNED || t.status === TASK_STATUS.TODO || t.status === TASK_STATUS.UNDER_REVIEW).length;

  const overallProgress = totalTasks > 0
    ? Math.round(projectTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / totalTasks)
    : (selectedProject?.progress || 0);

  const remainingWorkPct = 100 - overallProgress;

  const totalEstHours = projectTasks.reduce((sum, t) => sum + (t.estimatedHours || 8), 0);
  const workedMs = projectTasks.reduce((sum, t) => sum + (t.timeTracking?.totalWorkedMs || 0), 0);
  const workedHours = Math.round(workedMs / 3600000);
  const remainingHours = Math.max(0, Math.round(totalEstHours * (remainingWorkPct / 100)));

  // Deadline calculation
  const deadlineDate = selectedProject?.deadline ? new Date(selectedProject.deadline) : new Date(Date.now() + 14 * 86400000);
  const daysRemaining = Math.max(0, Math.ceil((deadlineDate - new Date()) / (1000 * 60 * 60 * 24)));

  // Project Health Score
  const healthScore = Math.min(98, Math.max(40, Math.round(
    (overallProgress * 0.4) +
    ((100 - (daysRemaining <= 3 && overallProgress < 80 ? 40 : 10)) * 0.3) +
    (85 * 0.3)
  )));

  // Generate dynamic AI Analysis statements
  const aiAnalyses = useMemo(() => {
    const statements = [];
    if (daysRemaining > 5 && overallProgress >= 50) {
      statements.push({ text: `Project "${selectedProject?.name || 'Overall Team'}" is progressing on schedule for delivery.`, type: 'positive' });
    } else if (daysRemaining <= 5 && overallProgress < 75) {
      statements.push({ text: `Project deadline is in ${daysRemaining} days with ${remainingWorkPct}% work remaining. Acceleration required.`, type: 'warning' });
    }

    const highWorkloadMember = teamMembers.reduce((prev, curr) => (curr.workload > (prev?.workload || 0) ? curr : prev), null);
    if (highWorkloadMember && highWorkloadMember.workload >= 70) {
      statements.push({ text: `${highWorkloadMember.name} currently has the highest workload in the team (${highWorkloadMember.workload}%).`, type: 'warning' });
    }

    const availableMember = teamMembers.find(m => m.workload < 50 && m.id !== highWorkloadMember?.id);
    if (availableMember) {
      statements.push({ text: `${availableMember.name} has available capacity (${availableMember.workload}% workload) to assist with pending items.`, type: 'positive' });
    }

    const highRiskTasks = projectTasks.filter(t => calculateRiskLevel(t) === 'High');
    if (highRiskTasks.length > 0) {
      statements.push({ text: `${highRiskTasks.length} task(s) are approaching deadlines and flagged as high risk.`, type: 'warning' });
    } else {
      statements.push({ text: 'All active project tasks are currently operating within normal risk parameters.', type: 'positive' });
    }

    statements.push({ text: `Based on current sprint velocity (${workedHours}h logged), project completion is projected approximately 1 day ahead of deadline.`, type: 'info' });

    return statements;
  }, [selectedProject, daysRemaining, overallProgress, remainingWorkPct, teamMembers, projectTasks, workedHours]);

  // Generate dynamic AI Recommendations
  const aiRecommendations = useMemo(() => {
    const recs = [];
    const highWorkloadMember = teamMembers.reduce((prev, curr) => (curr.workload > (prev?.workload || 0) ? curr : prev), null);
    const availableMember = teamMembers.find(m => m.workload < 50 && m.id !== highWorkloadMember?.id);

    if (highWorkloadMember && availableMember) {
      recs.push({
        id: 'r1', icon: 'swap_horiz', title: 'Balance Team Workload',
        description: `Move one non-critical task from ${highWorkloadMember.name} (${highWorkloadMember.workload}%) to ${availableMember.name} (${availableMember.workload}%).`,
        priority: 'High',
      });
    }

    const underReviewTask = projectTasks.find(t => t.status === TASK_STATUS.UNDER_REVIEW);
    if (underReviewTask) {
      recs.push({
        id: 'r2', icon: 'rate_review', title: 'Complete Pending Review',
        description: `"${underReviewTask.title}" is waiting for Team Lead approval. Complete review to unblock downstream steps.`,
        priority: 'High',
      });
    }

    recs.push({
      id: 'r3', icon: 'priority_high', title: 'Prioritize Core Integration Blocker',
      description: 'Prioritize OAuth and API integration modules as they block secondary QA testing tasks.',
      priority: 'Medium',
    });

    recs.push({
      id: 'r4', icon: 'rule', title: 'Schedule Pre-completion QA Review',
      description: 'Schedule QA preparation and regression test suites before final frontend development completion.',
      priority: 'Medium',
    });

    return recs;
  }, [teamMembers, projectTasks]);

  return (
    <div className="team-ai-insights-page">
      {/* Top Header & Project Selector */}
      <div className="ai-insights-header">
        <div>
          <div className="ai-title-badge">
            <span className="material-symbols-outlined filled" style={{ fontSize: 20, color: 'var(--tertiary)' }}>auto_awesome</span>
            <span className="text-label-md" style={{ color: 'var(--tertiary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Team Intelligence & Health Monitor
            </span>
          </div>
          <h1 className="text-display-lg" style={{ fontSize: 32 }}>AI Insights & Velocity Analytics</h1>
        </div>

        {/* Project Selector Dropdown */}
        <div className="project-selector-wrap">
          <label className="input-label" style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--on-surface-variant)' }}>
            AI Insights For:
          </label>
          <select
            className="select-field project-select"
            value={selectedProjectId}
            onChange={e => setSelectedProjectId(e.target.value)}
          >
            <option value="all">📊 Overall Team View (All Projects)</option>
            {teamProjects.map(p => (
              <option key={p.id} value={p.id}>📁 {p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Project Health Overview Card */}
      <div className="health-overview-card card-ai animate-fade-in">
        <div className="health-card-header">
          <div>
            <span className="badge badge-ai">
              <span className="material-symbols-outlined" style={{ fontSize: 14 }}>favorite</span> PROJECT HEALTH
            </span>
            <h2 className="text-headline-md" style={{ marginTop: 8 }}>{selectedProject ? selectedProject.name : 'Overall Team Workspace'}</h2>
          </div>

          <div className="health-score-gauge">
            <span className="text-display-lg" style={{ color: 'var(--primary)', lineHeight: 1, fontSize: 44 }}>{healthScore}%</span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Health Score</span>
          </div>
        </div>

        {/* 6 Key Metrics Grid */}
        <div className="health-metrics-grid" style={{ marginTop: 20 }}>
          <div className="metric-box">
            <span className="text-caption">Overall Progress</span>
            <span className="text-headline-md" style={{ color: 'var(--primary)' }}>{overallProgress}%</span>
            <div className="progress-bar" style={{ marginTop: 6 }}>
              <div className="progress-bar-fill ai" style={{ width: `${overallProgress}%` }} />
            </div>
          </div>

          <div className="metric-box">
            <span className="text-caption">Completed Tasks</span>
            <span className="text-headline-md" style={{ color: 'var(--success)' }}>{completedTasks} / {totalTasks}</span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>tasks complete</span>
          </div>

          <div className="metric-box">
            <span className="text-caption">In Progress</span>
            <span className="text-headline-md" style={{ color: 'var(--tertiary)' }}>{inProgressTasks}</span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>active now</span>
          </div>

          <div className="metric-box">
            <span className="text-caption">Assigned / Pending</span>
            <span className="text-headline-md" style={{ color: 'var(--warning)' }}>{assignedTasks}</span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>queued</span>
          </div>

          <div className="metric-box">
            <span className="text-caption">Est. Remaining Time</span>
            <span className="text-headline-md" style={{ color: 'var(--on-surface)' }}>{remainingHours} hrs</span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>of work left</span>
          </div>

          <div className="metric-box">
            <span className="text-caption">Time Remaining</span>
            <span className="text-headline-md" style={{ color: daysRemaining <= 3 ? 'var(--error)' : 'var(--success)' }}>{daysRemaining} days</span>
            <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>until deadline</span>
          </div>
        </div>
      </div>

      {/* Main Grid: AI Analysis + Actionable Recommendations */}
      <div className="insights-main-grid">
        {/* Left: AI Analysis */}
        <div className="insights-col-left">
          <div className="insights-card card">
            <h3 className="text-headline-md" style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>psychology</span>
              AI Analysis & Velocity Report
            </h3>

            <div className="analysis-statements-list">
              {aiAnalyses.map((item, idx) => (
                <div key={idx} className="analysis-statement-item">
                  <span className="material-symbols-outlined" style={{
                    fontSize: 20,
                    color: item.type === 'positive' ? 'var(--success)' : item.type === 'warning' ? 'var(--error)' : 'var(--primary)'
                  }}>
                    {item.type === 'positive' ? 'check_circle' : item.type === 'warning' ? 'warning' : 'info'}
                  </span>
                  <span className="text-body-sm" style={{ color: 'var(--on-surface)' }}>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Actionable Recommendations Panel */}
        <div className="insights-col-right">
          <div className="insights-card card-ai">
            <div className="ai-card-badge">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>bolt</span>
              RECOMMENDED ACTIONS
            </div>
            <h3 className="text-headline-md" style={{ fontSize: 18, marginTop: 12, marginBottom: 16 }}>AI Optimization Steps</h3>

            <div className="recommendation-cards-list">
              {aiRecommendations.map((rec) => (
                <div key={rec.id} className="rec-card card">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 22, color: 'var(--tertiary)' }}>{rec.icon}</span>
                    <div>
                      <div className="text-body-sm" style={{ fontWeight: 700 }}>{rec.title}</div>
                      <div className="text-caption" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>{rec.description}</div>
                      <span className={`badge badge-${rec.priority.toLowerCase()}`} style={{ marginTop: 8, fontSize: 10 }}>
                        {rec.priority} Priority
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
