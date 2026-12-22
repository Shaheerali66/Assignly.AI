import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { ALL_SKILLS, TASK_PRIORITIES } from '../../types/constants';
import { analyzeTask } from '../../utils/aiEngine';
import './CreateTask.css';

function detectCategory(skills) {
  const lower = skills.map(s => s.toLowerCase());
  if (lower.some(s => ['figma', 'ui/ux design'].includes(s))) return 'UI/UX & Product Design';
  if (lower.some(s => ['react', 'vue.js', 'angular', 'd3.js', 'css', 'typescript'].includes(s))) return 'Frontend Development';
  if (lower.some(s => ['node.js', 'python', 'postgresql', 'mongodb', 'rest api', 'graphql'].includes(s))) return 'Backend Development';
  if (lower.some(s => ['aws', 'docker', 'kubernetes', 'devops', 'ci/cd'].includes(s))) return 'Cloud & DevOps';
  if (lower.some(s => ['testing'].includes(s))) return 'QA & Testing';
  return 'General Engineering';
}

export default function CreateTask() {
  const { addTask, projects } = useApp();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState(projects[0]?.id || 'p1');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('High');
  const [deadline, setDeadline] = useState('2026-01-15');
  const [estimatedHours, setEstimatedHours] = useState(20);
  const [taskType, setTaskType] = useState('Individual');
  const [selectedSkills, setSelectedSkills] = useState(['React', 'Node.js']);
  const [newSkill, setNewSkill] = useState('');
  const [aiResult, setAiResult] = useState(null);

  const handleAddSkill = (skill) => {
    const clean = (skill || '').trim();
    if (clean && !selectedSkills.includes(clean)) {
      setSelectedSkills([...selectedSkills, clean]);
    }
    setNewSkill('');
  };

  const handleRemoveSkill = (skill) => {
    setSelectedSkills(selectedSkills.filter(s => s !== skill));
  };

  // Auto-extract simple keywords from description when typed
  const extractFromDescription = useCallback(() => {
    const text = `${title} ${description}`.toLowerCase();
    if (text.trim().length < 5) return;
    const found = ALL_SKILLS.filter(skill => text.includes(skill.toLowerCase()));
    if (found.length > 0) {
      setSelectedSkills(prev => Array.from(new Set([...prev, ...found])));
    }
  }, [title, description]);

  useEffect(() => {
    const timer = setTimeout(() => {
      extractFromDescription();
      const result = analyzeTask({
        title: title || 'New Task',
        description,
        requiredSkills: selectedSkills,
        estimatedHours: Number(estimatedHours) || 8,
        priority,
      });
      setAiResult(result);
    }, 350);
    return () => clearTimeout(timer);
  }, [title, description, selectedSkills, estimatedHours, priority, extractFromDescription]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const project = projects.find(p => p.id === projectId);
    const newTask = addTask({
      title: title.trim(),
      description: description.trim(),
      department: project?.department || 'Engineering',
      assignedProject: projectId,
      priority,
      deadline,
      estimatedHours: Number(estimatedHours) || 8,
      taskType,
      requiredSkills: selectedSkills,
    });
    showToast('Task created. Loading candidate recommendations.', 'success');
    if (taskType === 'Team') {
      navigate(`/manager/team-assignment/${newTask.id}`);
    } else {
      navigate(`/manager/recommendations/${newTask.id}`);
    }
  };

  const detectedCategory = detectCategory(selectedSkills);

  return (
    <div className="create-task-page">
      <div>
        <h1 className="page-title">Create Task</h1>
        <p className="page-header-subtitle">
          Enter task requirements below. Edit the extracted skills and effort suggestion before finding matches.
        </p>
      </div>

      <div className="create-task-grid">
        {/* Left 60% Form */}
        <form onSubmit={handleSubmit} className="card task-form" id="create-task-form">
          <div className="input-group">
            <label className="input-label" htmlFor="task-title">Task Title</label>
            <input
              id="task-title"
              type="text"
              className="input-field"
              placeholder="e.g. Build E-Commerce Checkout API"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="task-project">Project</label>
            <select
              id="task-project"
              className="select-field"
              value={projectId}
              onChange={e => setProjectId(e.target.value)}
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.department})</option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="task-desc">Task Description (used for skill extraction)</label>
            <textarea
              id="task-desc"
              className="textarea-field"
              rows={5}
              placeholder="Describe deliverables, tools, frameworks (e.g. React, Node.js, PostgreSQL, Figma)..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="input-group">
              <label className="input-label" htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                className="select-field"
                value={priority}
                onChange={e => setPriority(e.target.value)}
              >
                {TASK_PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="task-deadline">Deadline</label>
              <input
                id="task-deadline"
                type="date"
                className="input-field"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Assignment Type</label>
            <div className="assign-type-toggle">
              <button
                type="button"
                className={`assign-type-btn ${taskType === 'Individual' ? 'active' : ''}`}
                onClick={() => setTaskType('Individual')}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>person</span>
                Individual
              </button>
              <button
                type="button"
                className={`assign-type-btn ${taskType === 'Team' ? 'active' : ''}`}
                onClick={() => setTaskType('Team')}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>groups</span>
                Team / Auto-Decompose
              </button>
            </div>
          </div>
        </form>

        {/* Right 40% AI Task Analysis Preview Box */}
        <div className="card-ai ai-preview-box">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h2 className="section-heading">AI Task Analysis Preview</h2>
            <span className="badge badge-primary">Live Draft</span>
          </div>

          <div className="input-group">
            <label className="input-label">Extracted Skills (editable)</label>
            <div className="preview-skills-wrap">
              {selectedSkills.map(skill => (
                <span key={skill} className="skill-chip skill-chip-primary">
                  {skill}
                  <button
                    type="button"
                    className="skill-chip-remove"
                    aria-label={`Remove ${skill}`}
                    onClick={() => handleRemoveSkill(skill)}
                  >
                    ×
                  </button>
                </span>
              ))}
              {selectedSkills.length === 0 && (
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>No skills selected yet.</span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <select
                className="select-field"
                value={newSkill}
                onChange={e => handleAddSkill(e.target.value)}
                aria-label="Add skill"
              >
                <option value="">+ Add Skill...</option>
                {ALL_SKILLS.filter(s => !selectedSkills.includes(s)).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label className="input-label" htmlFor="task-hours">Estimated Effort (hours)</label>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Suggestion</span>
            </div>
            <input
              id="task-hours"
              type="number"
              className="input-field"
              min={1}
              max={500}
              value={estimatedHours}
              onChange={e => setEstimatedHours(e.target.value)}
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Suggested range: {Math.max(1, Number(estimatedHours) - 4)}–{Number(estimatedHours) + 4} hours
            </span>
          </div>

          <div className="preview-metric-row">
            <span style={{ color: 'var(--text-secondary)' }}>Detected Category</span>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{detectedCategory}</span>
          </div>

          {aiResult && (
            <div className="preview-metric-row">
              <span style={{ color: 'var(--text-secondary)' }}>Suggested Difficulty</span>
              <span className={`badge ${aiResult.difficulty === 'Hard' ? 'badge-danger' : aiResult.difficulty === 'Medium' ? 'badge-warning' : 'badge-success'}`}>
                {aiResult.difficulty}
              </span>
            </div>
          )}

          {aiResult?.typeReasoning?.length > 0 && (
            <div className="callout-info" style={{ fontSize: 12 }}>
              <strong style={{ display: 'block', marginBottom: 4 }}>Preview Note</strong>
              {aiResult.typeReasoning[0]}
            </div>
          )}

          <button type="submit" form="create-task-form" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            Analyze &amp; Find Matches
          </button>
        </div>
      </div>
    </div>
  );
}
