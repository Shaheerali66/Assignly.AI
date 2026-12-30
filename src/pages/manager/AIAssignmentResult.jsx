import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import {
  rankCandidates,
  analyzeTask,
  determineAssignmentType,
  generateTeamRecommendations,
} from '../../utils/aiEngine';
import { Avatar, ProgressBar, WorkloadBar, EmptyState, SkeletonBlock } from '../../components/ui/FlatUI';
import './AIAssignmentResult.css';

export default function AIAssignmentResult() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { employees, dataLoading, getTaskById, assignTaskIndividual, assignTaskTeam, reassignTask } =
    useApp();
  const { showToast } = useToast();

  const task = getTaskById(taskId);
  const activeEmployees = employees.filter((e) => e.status !== 'deactivated');

  const [phase, setPhase] = useState('analyzing');
  const [viewMode, setViewMode] = useState('individual');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [rankedCandidates, setRankedCandidates] = useState([]);
  const [teamOptions, setTeamOptions] = useState([]);
  const [assignedEmployee, setAssignedEmployee] = useState(null);
  const [selectedTeamIndex, setSelectedTeamIndex] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const analyzedTaskIdRef = useRef(null);

  useEffect(() => {
    if (!task || activeEmployees.length === 0) return;
    if (analyzedTaskIdRef.current === task.id) return;
    analyzedTaskIdRef.current = task.id;

    let active = true;
    const timer = setTimeout(async () => {
      if (!active) return;
      const analysis = analyzeTask(task);
      const typeResult = determineAssignmentType(task);
      const ranked = rankCandidates(activeEmployees, task);
      const teams = generateTeamRecommendations(activeEmployees, task);

      setAnalysisResult({ ...analysis, typeResult });
      setRankedCandidates(ranked);
      setTeamOptions(teams);
      setViewMode(typeResult.type);

      if (typeResult.type === 'individual' && ranked.length > 0 && !task.assignedTo) {
        try {
          await assignTaskIndividual(task.id, ranked[0].employee.id, {
            auto: true,
            matchScore: ranked[0].finalScore,
          });
        } catch (err) {
          showToast(err.message || 'Auto-assignment failed.', 'error');
        }
        if (active) setAssignedEmployee(ranked[0]);
      } else if (ranked.length > 0) {
        setAssignedEmployee(ranked.find((c) => c.employee.id === task.assignedTo) || ranked[0]);
      }

      if (active) setPhase('result');
    }, 600);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [task, activeEmployees.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChangeEmployee = async (empId) => {
    if (!task || submitting) return;
    setSubmitting(true);
    try {
      await reassignTask(
        task.id,
        empId,
        'Manager switched assigned candidate from AI Assignment Result.'
      );
      const next = rankedCandidates.find((c) => c.employee.id === empId);
      setAssignedEmployee(next);
      showToast(`Reassigned to ${next?.employee?.name || 'candidate'}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to reassign task.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectTeam = async (teamIndex) => {
    const team = teamOptions[teamIndex];
    if (!team || !task || submitting) return;
    setSubmitting(true);
    try {
      setSelectedTeamIndex(teamIndex);
      await assignTaskTeam(task.id, {
        members: team.members,
        leadId: team.suggestedLead?.employeeId,
      });
      showToast(`Assigned ${team.label} (${team.size} members).`, 'success');
      navigate('/manager/tasks');
    } catch (err) {
      showToast(err.message || 'Failed to assign team.', 'error');
      setSelectedTeamIndex(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (!task && !dataLoading) {
    return (
      <EmptyState
        icon="search_off"
        title="Task not found"
        description="The requested task could not be located."
        actionLabel="Create Task"
        onAction={() => navigate('/manager/tasks/new')}
      />
    );
  }

  if (phase === 'analyzing' || !task) {
    return (
      <div className="ai-assignment-page">
        <div className="card assign-analyzing-card">
          <SkeletonBlock width={44} height={44} style={{ borderRadius: 10 }} />
          <h2 className="section-heading">Analyzing Task Requirements</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Scoring candidate skills, availability, and current workload
            {task ? ` for "${task.title}"` : ''}.
          </p>
          <div className="assign-steps">
            <div className="assign-step-row">
              <SkeletonBlock width={14} height={14} /> Extracting required skills
            </div>
            <div className="assign-step-row">
              <SkeletonBlock width={14} height={14} /> Checking current workloads
            </div>
            <div className="assign-step-row">
              <SkeletonBlock width={14} height={14} /> Preparing ranked suggestions
            </div>
          </div>
        </div>
      </div>
    );
  }

  const topMatch = assignedEmployee || rankedCandidates[0];
  const alternatives = rankedCandidates
    .filter((c) => c.employee.id !== topMatch?.employee?.id)
    .slice(0, 4);

  return (
    <div className="ai-assignment-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{task.title}</h1>
          <p className="page-header-subtitle">
            Review the suggested assignment or switch between Individual and Team options.
          </p>
        </div>
        <div className="view-toggle">
          <button
            type="button"
            className={`toggle-btn ${viewMode === 'individual' ? 'active' : ''}`}
            onClick={() => setViewMode('individual')}
          >
            Individual
          </button>
          <button
            type="button"
            className={`toggle-btn ${viewMode === 'team' ? 'active' : ''}`}
            onClick={() => setViewMode('team')}
          >
            Team
          </button>
        </div>
      </div>

      {analysisResult && (
        <div className="callout-info">
          <strong>Suggested Mode:</strong>{' '}
          {analysisResult.typeResult.type === 'team' ? 'Team Assignment' : 'Individual Assignment'} (
          {analysisResult.typeResult.confidence}% heuristic confidence)
          {analysisResult.typeResult.reasoning?.[0]
            ? ` — ${analysisResult.typeResult.reasoning[0]}`
            : ''}
        </div>
      )}

      {viewMode === 'individual' && topMatch && (
        <div className="grid-2" style={{ gridTemplateColumns: '1.6fr 1fr', alignItems: 'start' }}>
          <div className="card-ai" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Avatar src={topMatch.employee.avatar} name={topMatch.employee.name} size="xl" />
                <div>
                  <span className="badge badge-success" style={{ marginBottom: 4 }}>
                    Assigned Candidate
                  </span>
                  <h2 className="section-heading">{topMatch.employee.name}</h2>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {topMatch.employee.title}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--primary)' }}>
                  {topMatch.finalScore}%
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Match Score</div>
              </div>
            </div>

            <div className="grid-2">
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Skill Match
                </div>
                <ProgressBar value={topMatch.breakdown.skillMatch} small />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Availability
                </div>
                <ProgressBar value={topMatch.breakdown.availability} tone="success" small />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Current Workload
                </div>
                <WorkloadBar value={topMatch.employee.workload} small />
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  Experience
                </div>
                <ProgressBar value={topMatch.breakdown.experience} small />
              </div>
            </div>

            <div className="callout-info" style={{ fontSize: 13 }}>
              {topMatch.explanation.join(' ')}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/manager/tasks" className="btn btn-primary">
                Keep Assignment
              </Link>
              <Link to={`/manager/recommendations/${task.id}`} className="btn btn-secondary">
                Open Full Comparison
              </Link>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 className="card-title">Alternative Candidates</h3>
            {alternatives.map((c) => (
              <div
                key={c.employee.id}
                className="team-member-row"
                style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div className="user-pill">
                    <Avatar src={c.employee.avatar} name={c.employee.name} size="sm" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{c.employee.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {c.employee.workload}% workload
                      </div>
                    </div>
                  </div>
                  <strong style={{ color: 'var(--primary)' }}>{c.finalScore}%</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={submitting}
                  onClick={() => handleChangeEmployee(c.employee.id)}
                >
                  Switch to {c.employee.name.split(' ')[0]}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'team' && (
        <div className="team-options-grid">
          {teamOptions.map((team, idx) => (
            <div
              key={idx}
              className={`team-option-card ${selectedTeamIndex === idx ? 'selected' : ''}`}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <div>
                  <h3 className="card-title">{team.label}</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{team.description}</p>
                </div>
                <span className="badge badge-primary">{team.overallScore}%</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {team.members.map((m) => (
                  <div key={m.employeeId} className="team-member-row">
                    <Avatar src={m.employee.avatar} name={m.employee.name} size="sm" />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{m.employee.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.role}</div>
                    </div>
                    {m.employeeId === team.suggestedLead?.employeeId && (
                      <span className="badge badge-primary">Lead</span>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%', marginTop: 'auto' }}
                disabled={submitting}
                onClick={() => handleSelectTeam(idx)}
              >
                {submitting && selectedTeamIndex === idx ? 'Assigning...' : 'Select This Team'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}