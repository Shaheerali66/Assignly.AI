import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { rankCandidates, analyzeTask, determineAssignmentType, generateTeamRecommendations, simulateWhatIf } from '../../utils/aiEngine';
import './AIAssignmentResult.css';

export default function AIAssignmentResult() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { tasks, employees, getTaskById, assignTaskIndividual, assignTaskTeam, reassignTask } = useApp();

  const task = getTaskById(taskId);

  const [phase, setPhase] = useState('analyzing'); // 'analyzing' | 'result'
  const [viewMode, setViewMode] = useState(null); // 'individual' | 'team'
  const [analysisResult, setAnalysisResult] = useState(null);
  const [rankedCandidates, setRankedCandidates] = useState([]);
  const [teamOptions, setTeamOptions] = useState([]);
  const [assignedEmployee, setAssignedEmployee] = useState(null);
  const [showSimModal, setShowSimModal] = useState(false);
  const [selectedSimCandidate, setSelectedSimCandidate] = useState(null);
  const [selectedTeamIndex, setSelectedTeamIndex] = useState(null);

  useEffect(() => {
    if (!task) return;

    // Phase 1: AI analysis animation
    const timer = setTimeout(() => {
      const analysis = analyzeTask(task);
      const typeResult = determineAssignmentType(task);
      const ranked = rankCandidates(employees, task);
      const teams = generateTeamRecommendations(employees, task);

      setAnalysisResult({ ...analysis, typeResult });
      setRankedCandidates(ranked);
      setTeamOptions(teams);
      setViewMode(typeResult.type);

      // Auto-assign if individual
      if (typeResult.type === 'individual' && ranked.length > 0) {
        const topMatch = ranked[0];
        assignTaskIndividual(task.id, topMatch.employee.id, {
          auto: true,
          matchScore: topMatch.finalScore,
        });
        setAssignedEmployee(topMatch);
      }

      setPhase('result');
    }, 1800);

    return () => clearTimeout(timer);
  }, [taskId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChangeEmployee = (empId) => {
    reassignTask(task.id, empId);
    const newAssigned = rankedCandidates.find(c => c.employee.id === empId);
    setAssignedEmployee(newAssigned);
  };

  const handleSelectTeam = (teamIndex) => {
    const team = teamOptions[teamIndex];
    if (!team) return;
    setSelectedTeamIndex(teamIndex);
    assignTaskTeam(task.id, {
      members: team.members,
      leadId: team.suggestedLead?.employeeId,
    });
    setTimeout(() => navigate('/manager/tasks'), 1500);
  };

  if (!task) {
    return (
      <div className="ai-assignment-page">
        <div className="ai-assignment-empty">
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--outline)' }}>search_off</span>
          <p>Task not found. <button className="btn btn-primary" onClick={() => navigate('/manager/tasks/new')}>Create a New Task</button></p>
        </div>
      </div>
    );
  }

  // ─── Phase 1: Analyzing ───
  if (phase === 'analyzing') {
    return (
      <div className="ai-assignment-page">
        <div className="ai-analyzing-container animate-fade-in">
          <div className="ai-analyzing-card card-ai">
            <div className="ai-pulse-ring">
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--primary)' }}>neurology</span>
            </div>
            <h2 className="text-headline-md" style={{ marginTop: 24 }}>Assignly AI is analyzing your task...</h2>
            <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 8 }}>
              Evaluating skill requirements, team capacity, workload balance, and historical performance data.
            </p>
            <div className="ai-analyzing-steps">
              <div className="analyzing-step active"><span className="material-symbols-outlined" style={{ fontSize: 18 }}>check_circle</span> Extracting required skills</div>
              <div className="analyzing-step active"><span className="material-symbols-outlined" style={{ fontSize: 18 }}>check_circle</span> Analyzing complexity</div>
              <div className="analyzing-step pending"><span className="material-symbols-outlined" style={{ fontSize: 18 }}>pending</span> Scoring candidates</div>
              <div className="analyzing-step pending"><span className="material-symbols-outlined" style={{ fontSize: 18 }}>pending</span> Determining optimal assignment</div>
            </div>
            <div className="ai-thinking-bar" style={{ marginTop: 24 }}>
              <div className="ai-thinking-shimmer" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const topMatch = rankedCandidates[0];
  const alternatives = rankedCandidates.slice(1, 5);
  const simResult = selectedSimCandidate ? simulateWhatIf(selectedSimCandidate, task, employees) : null;

  // ─── Phase 2: Results ───
  return (
    <div className="ai-assignment-page">
      {/* Header */}
      <div className="ai-page-header">
        <div className="header-left">
          <div className="ai-title-badge">
            <span className="material-symbols-outlined filled" style={{ fontSize: 20, color: 'var(--primary)' }}>auto_awesome</span>
            <span className="text-label-md" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              AI Assignment Complete
            </span>
          </div>
          <h1 className="text-display-lg" style={{ fontSize: 32 }}>{task.title}</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            {viewMode === 'individual'
              ? 'Assignly AI has analyzed the task and automatically assigned the best candidate.'
              : 'Assignly AI recommends a team for this complex task. Select your preferred team option.'}
          </p>
        </div>
        <div className="header-right" style={{ display: 'flex', gap: 8 }}>
          <button className={`btn ${viewMode === 'individual' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('individual')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>person</span> Individual
          </button>
          <button className={`btn ${viewMode === 'team' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setViewMode('team')}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>groups</span> Team
          </button>
        </div>
      </div>

      {/* AI Type Recommendation Banner */}
      <div className="ai-type-banner card-ai animate-fade-in">
        <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--tertiary)' }}>psychology</span>
        <div>
          <span className="text-body-sm" style={{ fontWeight: 600 }}>
            AI Recommendation: {analysisResult?.typeResult?.type === 'team' ? 'Team Assignment' : 'Individual Assignment'}
          </span>
          <span className="text-caption" style={{ color: 'var(--on-surface-variant)', marginLeft: 8 }}>
            {analysisResult?.typeResult?.confidence}% confidence
          </span>
        </div>
        {analysisResult?.typeResult?.reasoning?.map((r, i) => (
          <span key={i} className="text-caption" style={{ color: 'var(--on-surface-variant)', display: 'block', marginLeft: 28 }}>• {r}</span>
        ))}
      </div>

      {/* ─── INDIVIDUAL VIEW ─── */}
      {viewMode === 'individual' && (
        <div className="ai-main-grid animate-fade-in">
          {/* Left: Assigned Employee */}
          <div className="ai-col-left">
            {/* Auto-assignment confirmation */}
            <div className="auto-assign-banner">
              <span className="material-symbols-outlined" style={{ fontSize: 24, color: 'var(--success)' }}>check_circle</span>
              <div>
                <div className="text-body-md" style={{ fontWeight: 600 }}>
                  Assignly AI has automatically assigned this task to {assignedEmployee?.employee?.name || topMatch?.employee?.name}
                </div>
                <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>
                  Task status updated to Assigned • You can change this assignment below
                </div>
              </div>
            </div>

            {/* Top Match Card */}
            <div className="top-match-card card-ai">
              <div className="top-match-accent-border" />
              <div className="top-match-header">
                <div className="user-profile-wrap">
                  <div className="avatar-wrap">
                    <img src={(assignedEmployee || topMatch)?.employee?.avatar} alt="" className="user-avatar-xl" />
                    <span className="status-dot-online" />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h2 className="text-headline-md">{(assignedEmployee || topMatch)?.employee?.name}</h2>
                      <span className="badge badge-ai-assigned">
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>auto_awesome</span> AI ASSIGNED
                      </span>
                    </div>
                    <span className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>
                      {(assignedEmployee || topMatch)?.employee?.title}
                    </span>
                  </div>
                </div>
                <div className="match-score-badge">
                  <div className="score-number-wrap">
                    <span className="text-display-lg" style={{ color: 'var(--primary)', lineHeight: 1 }}>{(assignedEmployee || topMatch)?.finalScore}</span>
                    <span className="text-headline-lg" style={{ color: 'rgba(0,61,155,0.6)' }}>%</span>
                  </div>
                  <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Confidence Score</span>
                </div>
              </div>

              {/* Metric Breakdown */}
              <div className="metric-breakdown-grid">
                {[
                  { label: 'Skill Match', value: (assignedEmployee || topMatch)?.breakdown?.skillMatch, color: 'var(--primary)' },
                  { label: 'Availability', value: (assignedEmployee || topMatch)?.breakdown?.availability, color: 'var(--tertiary)' },
                  { label: 'Workload Impact', value: (assignedEmployee || topMatch)?.breakdown?.workloadBalance, color: 'var(--secondary)' },
                  { label: 'Performance', value: (assignedEmployee || topMatch)?.breakdown?.performance, color: 'var(--success)' },
                  { label: 'Experience', value: (assignedEmployee || topMatch)?.breakdown?.experience, color: 'var(--warning)' },
                ].map((m, i) => (
                  <div key={i} className="breakdown-item">
                    <div className="breakdown-label">
                      <span className="text-caption">{m.label}</span>
                      <span className="text-body-sm" style={{ fontWeight: 600 }}>{m.value}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-bar-fill" style={{ width: `${m.value}%`, background: m.color }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Why Section */}
              <div className="why-section">
                <h3 className="text-body-lg" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--tertiary)', fontSize: 20 }}>psychology</span>
                  Why {(assignedEmployee || topMatch)?.employee?.name?.split(' ')[0]}?
                </h3>
                <div className="reasons-grid">
                  {(assignedEmployee || topMatch)?.explanation?.map((reason, i) => (
                    <div key={i} className="reason-card">
                      <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>check_circle</span>
                      <span className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="action-buttons">
                <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={() => navigate('/manager/tasks')}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>check</span>
                  Keep AI Assignment
                </button>
                <button className="btn btn-secondary btn-lg" style={{ flex: 1 }} onClick={() => setShowSimModal(true)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>compare_arrows</span>
                  Compare Candidates
                </button>
              </div>
            </div>
          </div>

          {/* Right: Alternatives */}
          <div className="ai-col-right">
            <div className="alt-header">
              <h3 className="text-headline-md" style={{ fontSize: 18 }}>Alternative Options</h3>
            </div>
            <div className="alternatives-list">
              {alternatives.map((cand) => (
                <div key={cand.employee.id} className="alt-card card">
                  <div className="alt-card-top">
                    <div className="alt-user">
                      <img src={cand.employee.avatar} alt="" className="user-avatar-md" />
                      <div>
                        <div className="text-body-md" style={{ fontWeight: 600 }}>{cand.employee.name}</div>
                        <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{cand.employee.title}</div>
                      </div>
                    </div>
                    <div className="alt-score text-headline-lg-mobile">{cand.finalScore}%</div>
                  </div>
                  <div className="alt-tags">
                    {cand.tags.map((t, i) => (
                      <span key={i} className={`badge ${t.type === 'positive' ? 'badge-low' : t.type === 'warning' ? 'badge-high' : 'badge-medium'}`}>{t.label}</span>
                    ))}
                  </div>
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, width: '100%' }} onClick={() => handleChangeEmployee(cand.employee.id)}>
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>swap_horiz</span>
                    Choose This Employee
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── TEAM VIEW ─── */}
      {viewMode === 'team' && (
        <div className="team-view animate-fade-in">
          {/* Required Expertise */}
          <div className="expertise-card card">
            <h3 className="text-headline-md" style={{ fontSize: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)' }}>hub</span>
              Required Expertise
            </h3>
            <div className="expertise-tags" style={{ marginTop: 12 }}>
              {task.requiredSkills?.map(s => (
                <span key={s} className="badge badge-primary">{s}</span>
              ))}
            </div>
          </div>

          {/* Team Options Grid */}
          <div className="team-options-grid">
            {teamOptions.map((team, idx) => (
              <div key={idx} className={`team-option-card card ${selectedTeamIndex === idx ? 'selected' : ''}`}>
                {idx === 0 && <div className="best-match-ribbon">Best Match</div>}
                <div className="team-option-header">
                  <div>
                    <h3 className="text-headline-md" style={{ fontSize: 18 }}>{team.label}</h3>
                    <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{team.description}</span>
                  </div>
                  <div className="team-score-badge">
                    <span className="text-display-lg" style={{ fontSize: 28, color: 'var(--primary)' }}>{team.overallScore}%</span>
                    <span className="text-caption">Score</span>
                  </div>
                </div>

                {/* Team Metrics */}
                <div className="team-metrics-row">
                  <div className="team-metric-pill">
                    <span className="text-caption">Members</span>
                    <span className="text-body-sm" style={{ fontWeight: 700 }}>{team.size}</span>
                  </div>
                  <div className="team-metric-pill">
                    <span className="text-caption">Skill Coverage</span>
                    <span className="text-body-sm" style={{ fontWeight: 700, color: team.skillCoverage >= 80 ? 'var(--success)' : 'var(--warning)' }}>{team.skillCoverage}%</span>
                  </div>
                  <div className="team-metric-pill">
                    <span className="text-caption">Avg Workload</span>
                    <span className="text-body-sm" style={{ fontWeight: 700, color: team.avgWorkload > 70 ? 'var(--error)' : 'var(--on-surface)' }}>{team.avgWorkload}%</span>
                  </div>
                  <div className="team-metric-pill">
                    <span className="text-caption">Risk</span>
                    <span className={`badge badge-${team.riskLevel.toLowerCase()}`}>{team.riskLevel}</span>
                  </div>
                </div>

                {/* Team Members */}
                <div className="team-members-list">
                  {team.members.map(m => (
                    <div key={m.employeeId} className={`team-member-row ${m.employeeId === team.suggestedLead?.employeeId ? 'is-lead' : ''}`}>
                      <img src={m.employee.avatar} alt="" className="user-avatar-sm" />
                      <div style={{ flex: 1 }}>
                        <div className="text-body-sm" style={{ fontWeight: 600 }}>{m.employee.name}</div>
                        <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{m.role}</div>
                      </div>
                      {m.employeeId === team.suggestedLead?.employeeId && (
                        <span className="badge badge-ai-lead">
                          <span className="material-symbols-outlined" style={{ fontSize: 12 }}>star</span> Lead
                        </span>
                      )}
                      <span className="text-caption" style={{ fontWeight: 600 }}>{m.individualScore}%</span>
                    </div>
                  ))}
                </div>

                {/* Suggested Lead */}
                {team.suggestedLead && (
                  <div className="suggested-lead-box">
                    <span className="text-caption" style={{ fontWeight: 600, color: 'var(--tertiary)' }}>AI Suggested Team Lead</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                      <img src={team.suggestedLead.employee.avatar} alt="" className="user-avatar-sm" />
                      <span className="text-body-sm" style={{ fontWeight: 600 }}>{team.suggestedLead.employee.name}</span>
                    </div>
                    <div style={{ marginTop: 4 }}>
                      {team.suggestedLead.reasons.map((r, i) => (
                        <span key={i} className="text-caption" style={{ color: 'var(--on-surface-variant)', display: 'block' }}>✓ {r}</span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  className={`btn ${selectedTeamIndex === idx ? 'btn-primary' : 'btn-ai'} btn-lg`}
                  style={{ width: '100%', marginTop: 16 }}
                  onClick={() => handleSelectTeam(idx)}
                  disabled={selectedTeamIndex !== null}
                >
                  {selectedTeamIndex === idx ? (
                    <><span className="material-symbols-outlined" style={{ fontSize: 18 }}>check_circle</span> Team Assigned!</>
                  ) : (
                    <><span className="material-symbols-outlined" style={{ fontSize: 18 }}>group_add</span> Select This Team</>
                  )}
                </button>
              </div>
            ))}
          </div>

          {/* View Individual Option */}
          {topMatch && (
            <div className="individual-fallback card" style={{ marginTop: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src={topMatch.employee.avatar} alt="" className="user-avatar-md" />
                <div>
                  <div className="text-body-md" style={{ fontWeight: 600 }}>Best Individual Candidate: {topMatch.employee.name}</div>
                  <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{topMatch.employee.title} • {topMatch.finalScore}% match</div>
                </div>
                <button className="btn btn-secondary" style={{ marginLeft: 'auto' }} onClick={() => setViewMode('individual')}>
                  View Individual Option
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Simulation Modal */}
      {showSimModal && (
        <div className="overlay" onClick={() => setShowSimModal(false)}>
          <div className="sim-modal card animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-headline-md">Compare Candidates</h3>
              <button className="icon-btn" onClick={() => setShowSimModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="sim-candidate-select">
              <label className="input-label">Select Candidate:</label>
              <select
                className="select-field"
                value={selectedSimCandidate?.id || topMatch?.employee?.id}
                onChange={e => setSelectedSimCandidate(employees.find(emp => emp.id === e.target.value))}
              >
                {rankedCandidates.map(c => (
                  <option key={c.employee.id} value={c.employee.id}>
                    {c.employee.name} ({c.finalScore}% match)
                  </option>
                ))}
              </select>
            </div>
            {simResult && (
              <div className="sim-results-body">
                <div className="sim-result-metric">
                  <span className="text-caption">Match Score</span>
                  <span className="text-headline-md" style={{ color: 'var(--primary)' }}>{simResult.matchScore}%</span>
                </div>
                <div className="sim-result-metric">
                  <span className="text-caption">Projected Workload</span>
                  <span className="text-headline-md" style={{ color: simResult.projectedWorkload > 80 ? 'var(--error)' : 'var(--on-surface)' }}>
                    {simResult.projectedWorkload}%
                  </span>
                </div>
                <div className="sim-result-metric">
                  <span className="text-caption">On-Time Probability</span>
                  <span className="text-headline-md" style={{ color: 'var(--success)' }}>{simResult.deadlineSuccessProbability}%</span>
                </div>
                <div className="sim-recommendation-box" style={{ background: simResult.riskLevel === 'High' ? 'var(--error-container)' : 'var(--surface-container-low)' }}>
                  <span className="text-body-sm" style={{ fontWeight: 600 }}>Recommendation:</span>
                  <p className="text-caption" style={{ marginTop: 2 }}>{simResult.recommendation}</p>
                </div>
              </div>
            )}
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowSimModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { handleChangeEmployee(selectedSimCandidate?.id || topMatch?.employee?.id); setShowSimModal(false); }}>
                Assign {selectedSimCandidate?.name?.split(' ')[0] || topMatch?.employee?.name?.split(' ')[0]}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
