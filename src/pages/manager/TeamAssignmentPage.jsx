import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { ALL_SKILLS } from '../../types/constants';
import { EmptyState } from '../../components/ui/FlatUI';

const defaultTemplate = [
  { id: 'sub-1', title: 'UI/UX Design & Wireframes', skill: 'UI/UX Design', hours: 24, dependency: '', assigneeId: 'e7' },
  { id: 'sub-2', title: 'Database Schema Design', skill: 'PostgreSQL', hours: 20, dependency: '', assigneeId: 'e3' },
  { id: 'sub-3', title: 'Frontend Implementation', skill: 'React', hours: 40, dependency: 'UI/UX Design & Wireframes', assigneeId: 'e1' },
  { id: 'sub-4', title: 'Backend REST API', skill: 'Node.js', hours: 44, dependency: 'Database Schema Design', assigneeId: 'e3' },
  { id: 'sub-5', title: 'QA & Regression Testing', skill: 'Testing', hours: 24, dependency: 'Frontend Implementation', assigneeId: 'e6' },
];

export default function TeamAssignmentPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { tasks, employees, assignTaskTeam, updateTask } = useApp();
  const { showToast } = useToast();

  const [selectedTaskId, setSelectedTaskId] = useState(taskId || '');
  const task = useMemo(() => {
    const id = taskId || selectedTaskId;
    if (id) return tasks.find(t => t.id === id);
    return tasks.find(t => t.taskType === 'Team') || tasks[0] || null;
  }, [taskId, selectedTaskId, tasks]);

  const activeEmployees = employees.filter(e => e.status !== 'deactivated');

  const [subtasks, setSubtasks] = useState(defaultTemplate);

  const handleGenerate = () => {
    const skills = task?.requiredSkills?.length ? task.requiredSkills : ['UI/UX Design', 'React', 'Node.js', 'Testing'];
    const generated = skills.map((skill, idx) => {
      const best = activeEmployees.find(e => e.skills?.some(s => s.name.toLowerCase() === skill.toLowerCase())) || activeEmployees[idx % activeEmployees.length];
      return {
        id: `sub-gen-${Date.now()}-${idx}`,
        title: `${skill} Module`,
        skill,
        hours: Math.max(8, Math.round((task?.estimatedHours || 80) / skills.length)),
        dependency: idx > 0 ? `${skills[idx - 1]} Module` : '',
        assigneeId: best?.id || activeEmployees[0]?.id || '',
      };
    });
    setSubtasks(generated);
    showToast(`Generated ${generated.length} draft subtasks from task skills.`, 'info');
  };

  const updateRow = (id, field, value) => {
    setSubtasks(prev => prev.map(row => row.id === id ? { ...row, [field]: value } : row));
  };

  const deleteRow = (id) => {
    setSubtasks(prev => prev.filter(row => row.id !== id));
  };

  const moveRow = (index, dir) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= subtasks.length) return;
    const copy = [...subtasks];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setSubtasks(copy);
  };

  const addRow = () => {
    setSubtasks(prev => [
      ...prev,
      { id: `sub-${Date.now()}`, title: 'New Subtask', skill: 'React', hours: 8, dependency: '', assigneeId: activeEmployees[0]?.id || '' },
    ]);
  };

  const totalHours = subtasks.reduce((sum, s) => sum + (Number(s.hours) || 0), 0);

  const handleApproveAll = () => {
    if (!task) return;
    const uniqueIds = Array.from(new Set(subtasks.map(s => s.assigneeId).filter(Boolean)));
    const members = uniqueIds.map(id => {
      const roles = subtasks.filter(s => s.assigneeId === id).map(s => s.skill);
      return { employeeId: id, role: roles.join(' / ') || 'Specialist' };
    });
    assignTaskTeam(task.id, { members, leadId: members[0]?.employeeId });
    updateTask(task.id, {
      subtasks: subtasks.map(s => ({
        id: s.id,
        title: s.title,
        skill: s.skill,
        estimatedHours: Number(s.hours) || 0,
        dependency: s.dependency,
        assigneeId: s.assigneeId,
        completed: false,
      })),
    });
    showToast(`Approved and assigned ${subtasks.length} subtasks (${totalHours}h total).`, 'success');
    navigate('/manager/tasks');
  };

  if (!task) {
    return (
      <EmptyState
        icon="account_tree"
        title="No parent task available"
        description="Create a task first to decompose it into subtasks."
        actionLabel="Create Task"
        onAction={() => navigate('/manager/tasks/new')}
      />
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 80 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Assignment &amp; Decomposition</h1>
          <p className="page-header-subtitle">
            Break down large projects into editable subtasks, dependencies, and balanced assignees.
          </p>
        </div>
        <div className="page-header-actions">
          <select
            className="select-field"
            style={{ width: 230 }}
            value={task.id}
            onChange={e => setSelectedTaskId(e.target.value)}
            aria-label="Select parent task"
          >
            {tasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <button type="button" className="btn btn-secondary" onClick={handleGenerate}>
            Generate Subtasks
          </button>
          <button type="button" className="btn btn-secondary" onClick={addRow}>
            + Add Row
          </button>
        </div>
      </div>

      {/* Parent Task Header */}
      <div className="card-muted" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Parent Task</div>
          <div className="section-heading" style={{ marginTop: 2 }}>{task.title}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {(task.requiredSkills || []).map(s => <span key={s} className="skill-chip skill-chip-primary">{s}</span>)}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24, fontSize: 13 }}>
          <div><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Deadline</div><strong>{task.deadline || 'TBD'}</strong></div>
          <div><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Target Estimate</div><strong>{task.estimatedHours || 0}h</strong></div>
          <div><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Subtask Total</div><strong style={{ color: 'var(--primary)' }}>{totalHours}h</strong></div>
        </div>
      </div>

      {/* Editable Subtasks Table */}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ minWidth: 210 }}>Subtask Title</th>
              <th style={{ minWidth: 140 }}>Required Skill</th>
              <th style={{ width: 95 }}>Hours</th>
              <th style={{ minWidth: 180 }}>Dependency</th>
              <th style={{ minWidth: 210 }}>Recommended Assignee</th>
              <th style={{ width: 110 }}>Order / Del</th>
            </tr>
          </thead>
          <tbody>
            {subtasks.map((row, idx) => (
              <tr key={row.id}>
                <td>
                  <input
                    type="text"
                    className="input-field"
                    value={row.title}
                    onChange={e => updateRow(row.id, 'title', e.target.value)}
                  />
                </td>
                <td>
                  <select
                    className="select-field"
                    value={row.skill}
                    onChange={e => updateRow(row.id, 'skill', e.target.value)}
                  >
                    {ALL_SKILLS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    className="input-field"
                    min={1}
                    value={row.hours}
                    onChange={e => updateRow(row.id, 'hours', e.target.value)}
                  />
                </td>
                <td>
                  <select
                    className="select-field"
                    value={row.dependency}
                    onChange={e => updateRow(row.id, 'dependency', e.target.value)}
                  >
                    <option value="">None</option>
                    {subtasks.filter(other => other.id !== row.id).map(other => (
                      <option key={other.id} value={other.title}>Depends on: {other.title}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    className="select-field"
                    value={row.assigneeId}
                    onChange={e => updateRow(row.id, 'assigneeId', e.target.value)}
                  >
                    {activeEmployees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} ({emp.workload}% load{emp.workload > 80 ? ' — High' : ''})
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button type="button" className="icon-btn" onClick={() => moveRow(idx, -1)} disabled={idx === 0} title="Move up">
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_upward</span>
                    </button>
                    <button type="button" className="icon-btn" onClick={() => moveRow(idx, 1)} disabled={idx === subtasks.length - 1} title="Move down">
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_downward</span>
                    </button>
                    <button type="button" className="icon-btn" onClick={() => deleteRow(row.id)} title="Delete subtask" style={{ color: 'var(--danger)' }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Sticky Action Bar */}
      <div
        style={{
          position: 'sticky',
          bottom: 16,
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 10,
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          <strong>{subtasks.length}</strong> subtasks · Total estimated effort: <strong style={{ color: 'var(--text-primary)' }}>{totalHours} hours</strong>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleApproveAll} disabled={subtasks.length === 0}>
          Approve &amp; Assign All Subtasks
        </button>
      </div>
    </div>
  );
}
