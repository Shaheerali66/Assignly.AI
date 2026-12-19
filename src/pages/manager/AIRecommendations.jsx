import { useState, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { rankCandidates, simulateWhatIf } from '../../utils/aiEngine';
import { TASK_STATUS } from '../../types/constants';
import './AIRecommendations.css';

export default function AIRecommendations() {
  const { employees, tasks, assignTaskIndividual, reassignTask } = useApp();
  const navigate = useNavigate();
  const { taskId: routeTaskId } = useParams();

  // Use route param, or fallback to first unassigned/To Do task, or first task
  const targetTask = useMemo(() => {
    if (routeTaskId) return tasks.find(t => t.id === routeTaskId);
    // Find the latest unassigned task
    const unassigned = tasks.find(t => t.status === TASK_STATUS.TODO && !t.assignedTo);
    return unassigned || tasks[0];
  }, [routeTaskId, tasks]);

  const rankedCandidates = targetTask ? rankCandidates(employees, targetTask) : [];
  const topMatch = rankedCandidates[0];
  const alternatives = rankedCandidates.slice(1, 4);

  const [assignedSuccess, setAssignedSuccess] = useState(false);
  const [showSimulationModal, setShowSimulationModal] = useState(false);
  const [selectedSimCandidate, setSelectedSimCandidate] = useState(topMatch?.employee);

  const handleAssign = (empId) => {
    if (!targetTask) return;
    
    if (targetTask.assignedTo) {
      // Reassignment
      reassignTask(targetTask.id, empId);
    } else {
      // New assignment
      assignTaskIndividual(targetTask.id, empId, {
        auto: false,
        matchScore: rankedCandidates.find(c => c.employee.id === empId)?.finalScore,
      });
    }
    setAssignedSuccess(true);
    setTimeout(() => {
      navigate('/manager/tasks');
    }, 1500);
  };

  const simResult = selectedSimCandidate && targetTask ? simulateWhatIf(selectedSimCandidate, targetTask, employees) : null;

  if (!targetTask) {
    return (
      <div className="ai-recommendations-page">
        <div style={{ textAlign: 'center', padding: 64 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--outline)' }}>task_alt</span>
          <h2 className="text-headline-md" style={{ marginTop: 16 }}>No tasks available for recommendation</h2>
          <Link to="/manager/tasks/new" className="btn btn-primary" style={{ marginTop: 16 }}>Create a New Task</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-recommendations-page">
      {/* Top Header */}
      <div className="ai-page-header">
        <div className="header-left">
          <div className="ai-title-badge">
            <span className="material-symbols-outlined filled" style={{ fontSize: 20, color: 'var(--primary)' }}>auto_awesome</span>
            <span className="text-label-md" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Intelligent Allocation</span>
          </div>
          <h1 className="text-display-lg" style={{ fontSize: 36 }}>{targetTask.title}</h1>
          <p className="text-body-lg" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Analyzing team capacity, skill vectors, and historical velocity to determine optimal assignment.
          </p>
        </div>

        <div className="header-right">
          <button className="btn btn-secondary" onClick={() => setShowSimulationModal(true)}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>tune</span>
            Simulation Settings
          </button>
        </div>
      </div>

      {assignedSuccess && (
        <div className="success-banner animate-fade-in">
          <span className="material-symbols-outlined" style={{ fontSize: 24, color: 'var(--success)' }}>check_circle</span>
          <div>
            <div className="text-body-md" style={{ fontWeight: 600 }}>Task Successfully Assigned!</div>
            <div className="text-caption">Redirecting to Tasks Kanban Board...</div>
          </div>
        </div>
      )}

      {/* Main Grid: Recommended Card + Alternatives */}
      <div className="ai-main-grid">
        {/* Left Column: Top Match Card */}
        <div className="ai-col-left">
          {/* AI Thinking Shimmer Bar */}
          <div className="ai-thinking-bar">
            <div className="ai-thinking-shimmer" />
          </div>

          {/* Top Match Card */}
          {topMatch && (
            <div className="top-match-card card-ai">
              <div className="top-match-accent-border" />

              <div className="top-match-header">
                <div className="user-profile-wrap">
                  <div className="avatar-wrap">
                    <img src={topMatch.employee.avatar} alt={topMatch.employee.name} className="user-avatar-xl" />
                    <span className="status-dot-online" />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <h2 className="text-headline-md">{topMatch.employee.name}</h2>
                      <span className="badge badge-primary">
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>star</span> Top Match
                      </span>
                    </div>
                    <span className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>
                      {topMatch.employee.title}
                    </span>
                  </div>
                </div>

                {/* Match Score Gauge */}
                <div className="match-score-badge">
                  <div className="score-number-wrap">
                    <span className="text-display-lg" style={{ color: 'var(--primary)', lineHeight: 1 }}>{topMatch.finalScore}</span>
                    <span className="text-headline-lg" style={{ color: 'rgba(0,61,155,0.6)' }}>%</span>
                  </div>
                  <span className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Confidence Score</span>
                </div>
              </div>

              {/* Metric Breakdown Grid */}
              <div className="metric-breakdown-grid">
                <div className="breakdown-item">
                  <div className="breakdown-label">
                    <span className="text-caption">Skill Match</span>
                    <span className="text-body-sm" style={{ fontWeight: 600 }}>{topMatch.breakdown.skillMatch}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${topMatch.breakdown.skillMatch}%`, background: 'var(--primary)' }} />
                  </div>
                </div>

                <div className="breakdown-item">
                  <div className="breakdown-label">
                    <span className="text-caption">Availability</span>
                    <span className="text-body-sm" style={{ fontWeight: 600 }}>{topMatch.breakdown.availability}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${topMatch.breakdown.availability}%`, background: 'var(--tertiary)' }} />
                  </div>
                </div>

                <div className="breakdown-item">
                  <div className="breakdown-label">
                    <span className="text-caption">Workload Impact</span>
                    <span className="text-body-sm" style={{ fontWeight: 600 }}>{topMatch.breakdown.workloadBalance}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${topMatch.breakdown.workloadBalance}%`, background: 'var(--secondary)' }} />
                  </div>
                </div>
              </div>

              {/* Why Top Match? */}
              <div className="why-section">
                <h3 className="text-body-lg" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined filled" style={{ color: 'var(--tertiary)', fontSize: 20 }}>psychology</span>
                  Why {topMatch.employee.name.split(' ')[0]}?
                </h3>
                <div className="reasons-grid">
                  {topMatch.explanation.map((reason, i) => (
                    <div key={i} className="reason-card">
                      <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>check_circle</span>
                      <span className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="action-buttons">
                <button className="btn btn-ai btn-lg" style={{ flex: 1 }} onClick={() => handleAssign(topMatch.employee.id)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>assignment_ind</span>
                  Assign Recommended
                </button>
                <button className="btn btn-secondary btn-lg" style={{ flex: 1 }} onClick={() => setShowSimulationModal(true)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>compare_arrows</span>
                  Compare Candidates
                </button>
              </div>
            </div>
          )}

          {/* Velocity Projection Chart Card */}
          {topMatch && (
            <div className="velocity-chart-card card" style={{ marginTop: 24 }}>
              <h3 className="text-body-lg" style={{ fontWeight: 600 }}>Velocity Projection</h3>
              <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
                Assigning {topMatch.employee.name.split(' ')[0]} keeps team velocity stable. See how alternative assignments impact upcoming sprint capacity.
              </p>
              <div className="svg-chart-wrap">
                <svg className="velocity-svg" viewBox="0 0 800 180" preserveAspectRatio="none">
                  <path d="M0,180 L0,130 Q50,90 100,100 T200,70 T300,90 T400,50 T500,80 T600,30 T700,60 L800,10 L800,180 Z" fill="var(--primary)" opacity="0.08" />
                  <path d="M0,130 Q50,90 100,100 T200,70 T300,90 T400,50 T500,80 T600,30 T700,60 L800,10" fill="none" stroke="var(--primary)" strokeWidth="3" />
                  <path d="M0,150 Q50,130 100,140 T200,110 T300,130 T400,90 T500,120 T600,80 T700,100 L800,70" fill="none" stroke="var(--tertiary)" strokeDasharray="5,5" strokeWidth="2" />
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Alternative Candidates */}
        <div className="ai-col-right">
          <div className="alt-header">
            <h3 className="text-headline-md" style={{ fontSize: 18 }}>Alternative Options</h3>
            <span className="text-label-md" style={{ color: 'var(--primary)', textTransform: 'uppercase' }}>View All</span>
          </div>

          <div className="alternatives-list">
            {alternatives.map((cand, idx) => (
              <div
                key={cand.employee.id}
                className="alt-card card"
                onClick={() => {
                  setSelectedSimCandidate(cand.employee);
                  setShowSimulationModal(true);
                }}
              >
                <div className="alt-card-top">
                  <div className="alt-user">
                    <img src={cand.employee.avatar} alt={cand.employee.name} className="user-avatar-md" />
                    <div>
                      <div className="text-body-md" style={{ fontWeight: 600 }}>{cand.employee.name}</div>
                      <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{cand.employee.title}</div>
                    </div>
                  </div>
                  <div className="alt-score text-headline-lg-mobile">{cand.finalScore}%</div>
                </div>

                <div className="alt-tags">
                  {cand.tags.map((t, i) => (
                    <span key={i} className={`badge ${t.type === 'positive' ? 'badge-low' : 'badge-high'}`}>{t.label}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Simulation CTA Card */}
          <div className="sim-cta-card card">
            <span className="material-symbols-outlined" style={{ fontSize: 32, color: 'var(--tertiary)' }}>science</span>
            <span className="text-body-md" style={{ fontWeight: 600 }}>Not sure who to pick?</span>
            <button className="btn btn-outline" style={{ width: '100%', borderColor: 'var(--tertiary)', color: 'var(--tertiary)' }} onClick={() => setShowSimulationModal(true)}>
              Run What-If Simulation
            </button>
          </div>
        </div>
      </div>

      {/* Simulation Modal */}
      {showSimulationModal && (
        <div className="overlay" onClick={() => setShowSimulationModal(false)}>
          <div className="sim-modal card animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-headline-md">What-If Assignment Simulation</h3>
              <button className="icon-btn" onClick={() => setShowSimulationModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="sim-candidate-select">
              <label className="input-label">Select Candidate to Simulate:</label>
              <select
                className="select-field"
                value={selectedSimCandidate?.id}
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
              <button className="btn btn-secondary" onClick={() => setShowSimulationModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { handleAssign(selectedSimCandidate.id); setShowSimulationModal(false); }}>
                Assign {selectedSimCandidate?.name?.split(' ')[0]}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
