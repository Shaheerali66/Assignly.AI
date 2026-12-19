import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ALL_SKILLS, DEPARTMENTS, TASK_PRIORITIES } from '../../types/constants';
import { analyzeTask } from '../../utils/aiEngine';
import './CreateTask.css';

export default function CreateTask() {
  const { addTask } = useApp();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [priority, setPriority] = useState('High');
  const [deadline, setDeadline] = useState('2024-11-15');
  const [estimatedHours, setEstimatedHours] = useState(40);
  const [taskType, setTaskType] = useState('Individual');
  const [selectedSkills, setSelectedSkills] = useState(['React', 'D3.js', 'TypeScript']);
  const [customSkill, setCustomSkill] = useState('');
  const [aiResult, setAiResult] = useState(null);

  const handleAddSkill = (skill) => {
    if (skill && !selectedSkills.includes(skill)) {
      setSelectedSkills([...selectedSkills, skill]);
    }
  };

  const handleRemoveSkill = (skill) => {
    setSelectedSkills(selectedSkills.filter(s => s !== skill));
  };

  // Auto-analyze when enough fields are filled (debounced)
  const runAutoAnalysis = useCallback(() => {
    if (title.length >= 3 && selectedSkills.length >= 1 && estimatedHours > 0) {
      const result = analyzeTask({
        title, description, requiredSkills: selectedSkills,
        estimatedHours: parseInt(estimatedHours), priority,
      });
      setAiResult(result);
    }
  }, [title, description, selectedSkills, estimatedHours, priority]);

  useEffect(() => {
    const timer = setTimeout(runAutoAnalysis, 500);
    return () => clearTimeout(timer);
  }, [runAutoAnalysis]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const newTask = addTask({
      title,
      description,
      department,
      priority,
      deadline,
      estimatedHours: parseInt(estimatedHours),
      taskType,
      requiredSkills: selectedSkills,
    });

    // Navigate to AI Assignment Result page
    navigate(`/manager/ai-assignment/${newTask.id}`);
  };

  return (
    <div className="create-task-page">
      <div className="create-task-header">
        <h1 className="text-display-lg" style={{ fontSize: 28 }}>Create New Task</h1>
        <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
          Enter task requirements. Assignly AI will automatically analyze and assign the optimal candidate.
        </p>
      </div>

      <div className="create-task-grid">
        <form onSubmit={handleSubmit} className="task-form card">
          <div className="input-group">
            <label className="input-label">Task Title</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Build Analytics Dashboard"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea
              className="input-field"
              placeholder="Describe the scope, objectives, and deliverables..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="input-group">
              <label className="input-label">Department</label>
              <select className="select-field" value={department} onChange={e => setDepartment(e.target.value)}>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Priority</label>
              <select className="select-field" value={priority} onChange={e => setPriority(e.target.value)}>
                {TASK_PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row-2">
            <div className="input-group">
              <label className="input-label">Deadline</label>
              <input type="date" className="input-field" value={deadline} onChange={e => setDeadline(e.target.value)} required />
            </div>
            <div className="input-group">
              <label className="input-label">Estimated Effort (Hours)</label>
              <input type="number" className="input-field" value={estimatedHours} onChange={e => setEstimatedHours(e.target.value)} min={1} required />
            </div>
          </div>

          {/* Skill Selector */}
          <div className="input-group">
            <label className="input-label">Required Skills</label>
            <div className="skills-tags-wrap">
              {selectedSkills.map(s => (
                <span key={s} className="skill-tag badge badge-primary">
                  {s}
                  <span className="material-symbols-outlined" style={{ fontSize: 14, cursor: 'pointer' }} onClick={() => handleRemoveSkill(s)}>close</span>
                </span>
              ))}
            </div>

            <div className="skill-add-row" style={{ marginTop: 8 }}>
              <select className="select-field" style={{ flex: 1 }} onChange={e => { handleAddSkill(e.target.value); e.target.value = ''; }}>
                <option value="">Select a skill to add...</option>
                {ALL_SKILLS.filter(s => !selectedSkills.includes(s)).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-ai">
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>auto_awesome</span>
              Submit for AI Assignment
            </button>
          </div>
        </form>

        {/* AI Analysis Preview Card — auto-updates */}
        <div className="ai-preview-col">
          <div className="card-ai">
            <div className="ai-card-badge">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>auto_awesome</span>
              AI TASK ANALYZER
            </div>

            {aiResult ? (
              <div className="ai-analysis-results animate-fade-in" style={{ marginTop: 16 }}>
                <h3 className="text-headline-md" style={{ fontSize: 18 }}>Live Analysis</h3>

                <div className="analysis-metric" style={{ marginTop: 12 }}>
                  <span className="text-caption">Confidence Score:</span>
                  <span className="text-body-md" style={{ fontWeight: 600, color: 'var(--primary)' }}>{aiResult.confidence}%</span>
                </div>

                <div className="analysis-metric">
                  <span className="text-caption">Task Difficulty:</span>
                  <span className={`badge badge-${aiResult.difficulty === 'Hard' ? 'high' : aiResult.difficulty === 'Medium' ? 'medium' : 'low'}`}>{aiResult.difficulty}</span>
                </div>

                <div className="analysis-metric">
                  <span className="text-caption">Recommended Type:</span>
                  <span className="text-body-sm" style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                      {aiResult.recommendedType === 'team' ? 'groups' : 'person'}
                    </span>
                    {aiResult.recommendedType === 'team' ? 'Team Assignment' : 'Individual Assignment'}
                  </span>
                </div>

                <div className="analysis-metric">
                  <span className="text-caption">Type Confidence:</span>
                  <span className="text-body-md" style={{ fontWeight: 600, color: 'var(--tertiary)' }}>{aiResult.typeConfidence}%</span>
                </div>

                <div className="analysis-metric">
                  <span className="text-caption">Urgency Level:</span>
                  <span className={`badge badge-${aiResult.urgency === 'Immediate' || aiResult.urgency === 'High' ? 'high' : 'medium'}`}>{aiResult.urgency}</span>
                </div>

                {aiResult.typeReasoning?.length > 0 && (
                  <div style={{ marginTop: 8, padding: '8px 0', borderTop: '1px solid rgba(195,198,214,0.2)' }}>
                    <span className="text-caption" style={{ fontWeight: 600 }}>AI Reasoning:</span>
                    {aiResult.typeReasoning.map((r, i) => (
                      <div key={i} className="text-caption" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>• {r}</div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--on-surface-variant)' }}>
                <span className="material-symbols-outlined" style={{ fontSize: 40, color: 'var(--tertiary)' }}>neurology</span>
                <p className="text-body-sm" style={{ marginTop: 12 }}>
                  Fill in task details to see live AI analysis preview — assignment type, difficulty, and skill requirements.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
