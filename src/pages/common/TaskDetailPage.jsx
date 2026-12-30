import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { TASK_STATUS, ROLES } from '../../types/constants';
import { formatDuration } from '../../utils/aiEngine';
import { Avatar, PriorityBadge, StatusBadge, EmptyState } from '../../components/ui/FlatUI';
import DeleteTaskModal from '../../components/DeleteTaskModal';

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    getTaskById,
    employees,
    updateTask,
    updateTaskProgress,
    addTaskComment,
    submitTaskReview,
    approveTask,
    deleteTask,
  } = useApp();
  const { showToast } = useToast();

  const task = getTaskById(id);
  const [commentText, setCommentText] = useState('');
  const [commentType, setCommentType] = useState('comment');
  const [newSubtask, setNewSubtask] = useState('');
  const [rating, setRating] = useState(task?.feedback?.quality || 4);
  const [reviewNote, setReviewNote] = useState(task?.feedback?.notes || '');
  const [savingComment, setSavingComment] = useState(false);
  const [savingReview, setSavingReview] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (!task?.feedback) return;
    setRating(task.feedback.quality || 4);
    setReviewNote(task.feedback.notes || '');
  }, [task?.id, task?.feedback?.quality, task?.feedback?.notes]);

  if (!task) {
    return (
      <EmptyState
        icon="search_off"
        title="Task not found"
        description="This task may have been removed or the link is invalid."
        actionLabel="Go Back"
        onAction={() => navigate(-1)}
      />
    );
  }

  const assignee = employees.find((e) => e.id === task.assignedTo);
  const isManager = user?.role === ROLES.MANAGER || user?.role === ROLES.TEAM_LEAD;
  const canGiveFeedback = isManager || user?.role === ROLES.ADMIN;
  const canDelete = user?.role === ROLES.MANAGER || user?.role === ROLES.ADMIN;
  const actualHours = Math.round(((task.timeTracking?.totalWorkedMs || 0) / 3600000) * 10) / 10;

  const toggleSubtask = (stId) => {
    const updated = (task.subtasks || []).map((st) =>
      st.id === stId ? { ...st, completed: !st.completed } : st
    );
    updateTask(task.id, { subtasks: updated });
  };

  const handleAddSubtask = (e) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    updateTask(task.id, {
      subtasks: [
        ...(task.subtasks || []),
        { id: `st-${Date.now()}`, title: newSubtask.trim(), completed: false },
      ],
    });
    setNewSubtask('');
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || savingComment) return;
    setSavingComment(true);
    try {
      await addTaskComment(task.id, {
        userId: user?.id,
        userName: user?.name,
        type: commentType,
        text: commentText.trim(),
      });
      if (commentType === 'blocker') {
        await updateTask(task.id, { status: TASK_STATUS.BLOCKED, blockerReason: commentText.trim() });
      }
      setCommentText('');
      showToast(commentType === 'blocker' ? 'Blocker logged.' : 'Comment added.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to post entry.', 'error');
    } finally {
      setSavingComment(false);
    }
  };

  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (savingReview) return;
    setSavingReview(true);
    try {
      await submitTaskReview(task.id, {
        quality: Number(rating),
        timeliness: Number(rating),
        actualHours,
        notes: reviewNote.trim(),
      });
      showToast('Review & feedback saved.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save feedback.', 'error');
    } finally {
      setSavingReview(false);
    }
  };

  const handleApprove = async () => {
    try {
      await approveTask(task.id);
      showToast('Task marked Completed.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to approve task.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteTask(task.id);
      setShowDeleteModal(false);
      showToast('Task deleted successfully.', 'success');
      navigate('/manager/tasks');
    } catch (err) {
      showToast(err.message || 'Failed to delete task.', 'error');
    }
  };

  const dependencies = (task.subtasks || []).filter((s) => s.dependency);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h1 className="page-title">{task.title}</h1>
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>
          <p className="page-header-subtitle">
            {task.department} · Created {task.createdAt ? new Date(task.createdAt).toLocaleDateString() : 'N/A'}
          </p>
        </div>

        <div className="page-header-actions">
          {isManager && (
            <>
              <Link to={`/manager/recommendations/${task.id}`} className="btn btn-secondary">
                Match / Reassign
              </Link>
              {task.status !== TASK_STATUS.COMPLETED && (
                <button type="button" className="btn btn-success" onClick={handleApprove}>
                  Approve &amp; Complete
                </button>
              )}
            </>
          )}
          {canDelete && (
            <button
              type="button"
              className="btn btn-danger-outline"
              onClick={() => setShowDeleteModal(true)}
            >
              Delete Task
            </button>
          )}
        </div>
      </div>

      {/* 68 / 32 Two-Column Layout */}
      <div className="dashboard-main-split">
        {/* Left 68% */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <h2 className="section-heading" style={{ marginBottom: 8 }}>Description</h2>
            <p style={{ fontSize: 14, lineHeight: '22px', color: 'var(--text-secondary)' }}>
              {task.description}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
              {(task.requiredSkills || []).map((s) => (
                <span key={s} className="skill-chip skill-chip-primary">{s}</span>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="section-heading">Subtasks Checklist</h2>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {(task.subtasks || []).filter((s) => s.completed).length}/{(task.subtasks || []).length} done
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(task.subtasks || []).map((st) => (
                <label
                  key={st.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    border: '1px solid var(--border-default)',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: st.completed ? 'var(--bg-app)' : 'var(--bg-surface)',
                  }}
                >
                  <input type="checkbox" checked={!!st.completed} onChange={() => toggleSubtask(st.id)} />
                  <span
                    style={{
                      fontSize: 14,
                      textDecoration: st.completed ? 'line-through' : 'none',
                      color: st.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                    }}
                  >
                    {st.title}
                  </span>
                  {st.dependency && (
                    <span className="badge badge-neutral" style={{ marginLeft: 'auto' }}>
                      Depends on: {st.dependency}
                    </span>
                  )}
                </label>
              ))}
              {(task.subtasks || []).length === 0 && (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No subtasks yet.</p>
              )}
            </div>
            <form onSubmit={handleAddSubtask} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <input
                type="text"
                className="input-field"
                placeholder="Add subtask item..."
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary">Add</button>
            </form>
          </div>

          <div className="card">
            <h2 className="section-heading" style={{ marginBottom: 10 }}>Dependencies</h2>
            {dependencies.length > 0 ? (
              <ul style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                {dependencies.map((d) => (
                  <li key={d.id} style={{ padding: '8px 10px', border: '1px solid var(--border-default)', borderRadius: 6 }}>
                    <strong>{d.title}</strong> depends on <strong>{d.dependency}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                No explicit subtask dependencies configured. Use Team Assignment to define dependencies.
              </p>
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <h2 className="section-heading">Progress</h2>
              <strong style={{ color: 'var(--primary)' }}>{task.progress || 0}%</strong>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={task.progress || 0}
              className="flat-slider"
              onChange={(e) => updateTaskProgress(task.id, Number(e.target.value))}
            />
          </div>

          <div className="card">
            <h2 className="section-heading" style={{ marginBottom: 12 }}>Comments &amp; Blocker Log</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {(task.comments || []).map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: 10,
                    border: '1px solid var(--border-default)',
                    borderLeft: c.type === 'blocker' ? '3px solid var(--danger)' : '3px solid var(--border-strong)',
                    borderRadius: 6,
                    background: c.type === 'blocker' ? 'var(--danger-soft)' : 'var(--bg-app)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <strong>{c.userName || c.userId} {c.type === 'blocker' ? '(Blocker)' : ''}</strong>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-primary)' }}>{c.text}</p>
                </div>
              ))}
              {(task.comments || []).length === 0 && (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No comments or blockers logged yet.</p>
              )}
            </div>
            <form onSubmit={handleAddComment} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <textarea
                className="textarea-field"
                style={{ minHeight: 72 }}
                placeholder="Write a comment or log a blocker..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <select className="select-field" style={{ width: 160 }} value={commentType} onChange={(e) => setCommentType(e.target.value)}>
                  <option value="comment">Comment</option>
                  <option value="blocker">Blocker Entry</option>
                </select>
                <button type="submit" className="btn btn-primary btn-sm" disabled={savingComment}>
                  {savingComment ? 'Posting...' : 'Post Entry'}
                </button>
              </div>
            </form>
          </div>

          <div className="card">
            <h2 className="section-heading" style={{ marginBottom: 12 }}>Activity Timeline</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(task.activityHistory || []).length > 0 ? (
                task.activityHistory.map((act, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 13 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', marginTop: 6, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{act.details}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {act.at ? new Date(act.at).toLocaleString() : ''}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No activity recorded yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right 32% */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="card-title">Assignee</h2>
            {assignee ? (
              <div className="user-pill">
                <Avatar src={assignee.avatar} name={assignee.name} size="md" />
                <div>
                  <div style={{ fontWeight: 600 }}>{assignee.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {assignee.title} · {assignee.workload}% load
                  </div>
                </div>
              </div>
            ) : task.teamMembers && task.teamMembers.length > 0 ? (
              <span className="badge badge-info">Team Assignment ({task.teamMembers.length} members)</span>
            ) : (
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Unassigned</span>
            )}
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <h2 className="card-title">Task Metadata</h2>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Status</span>
              <StatusBadge status={task.status} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Priority</span>
              <PriorityBadge priority={task.priority} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Deadline</span>
              <strong>{task.deadline || 'TBD'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Estimated Hours</span>
              <strong>{task.estimatedHours || 0}h</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Actual Logged</span>
              <strong>{actualHours}h ({formatDuration(task.timeTracking?.totalWorkedMs || 0)})</strong>
            </div>
          </div>

          {(task.status === TASK_STATUS.COMPLETED || task.feedback || canGiveFeedback) && (
            <div className="card-ai" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 className="card-title">Review &amp; Feedback</h2>
              {task.feedback && !canGiveFeedback ? (
                <div style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div>Rating: <strong>{task.feedback.quality} / 5</strong></div>
                  <p style={{ color: 'var(--text-secondary)' }}>{task.feedback.notes || 'No written comment.'}</p>
                </div>
              ) : (
                <form onSubmit={handleSaveReview} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="input-group">
                    <label className="input-label">Rating (1–5)</label>
                    <select className="select-field" value={rating} onChange={(e) => setRating(e.target.value)}>
                      <option value={5}>5 — Excellent</option>
                      <option value={4}>4 — Good</option>
                      <option value={3}>3 — Satisfactory</option>
                      <option value={2}>2 — Needs Improvement</option>
                      <option value={1}>1 — Poor</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label">Feedback Comment</label>
                    <textarea
                      className="textarea-field"
                      style={{ minHeight: 72 }}
                      placeholder="Add feedback to improve future match quality..."
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={savingReview}>
                    {savingReview ? 'Saving...' : 'Save Feedback'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      <DeleteTaskModal
        task={task}
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}