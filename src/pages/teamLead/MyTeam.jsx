import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEPARTMENTS, ROLES } from '../../types/constants';
import { Avatar, WorkloadBar } from '../../components/ui/FlatUI';
import './MyTeam.css';

export default function MyTeam() {
  const { user } = useAuth();
  const {
    employees,
    teams,
    tasks,
    leaves,
    getCurrentEmployeeId,
    addTeamMember,
    removeTeamMember,
    reviewLeaveRequest,
  } = useApp();
  const { showToast } = useToast();

  const canManageTeam =
    user?.role === ROLES.TEAM_LEAD ||
    user?.role === ROLES.MANAGER ||
    user?.role === ROLES.ADMIN;

  const currentEmpId = user?.employeeId || getCurrentEmployeeId(user?.id);
  const currentTeam =
    teams.find((t) => (currentEmpId && t.lead === currentEmpId) || (user?.teamId && t.id === user.teamId)) ||
    teams[0] ||
    null;

  const activeMembers = employees.filter(
    (e) =>
      currentTeam &&
      (currentTeam.members?.includes(e.id) || e.id === currentTeam.lead) &&
      e.status !== 'deactivated'
  );
  const availableToAssign = employees.filter(
    (e) => e.status !== 'deactivated' && !activeMembers.some((m) => m.id === e.id)
  );
  const inactiveMembers = employees.filter(
    (e) => e.status === 'deactivated' || e.status === 'inactive'
  );

  const teamLeaves = leaves.filter(
    (l) =>
      (currentTeam && l.teamId === currentTeam.id) ||
      activeMembers.some((m) => m.id === l.employeeId)
  );

  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState('existing');
  const [selectedExistingId, setSelectedExistingId] = useState('');
  const [showRemoveModal, setShowRemoveModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyLeaveId, setBusyLeaveId] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Frontend Engineer',
    department: currentTeam?.department || 'Engineering',
    experience: 3,
    capacity: 40,
    username: '',
    password: '',
  });

  const handleAssignExisting = async (e) => {
    e.preventDefault();
    if (!currentTeam || !selectedExistingId) return;
    setSubmitting(true);
    try {
      await addTeamMember(currentTeam.id, selectedExistingId);
      const emp = employees.find((x) => x.id === selectedExistingId);
      showToast(`Added ${emp?.name || 'employee'} to ${currentTeam.name}.`, 'success');
      setSelectedExistingId('');
      setShowAddModal(false);
    } catch (err) {
      showToast(err.message || 'Failed to add member to team.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await addTeamMember({
        name: formData.name.trim(),
        email: formData.email.trim(),
        title: formData.role.trim() || 'Frontend Engineer',
        department: formData.department,
        experience: Number(formData.experience) || 1,
        capacity: Number(formData.capacity) || 40,
        username: formData.username.trim() || undefined,
        password: formData.password,
        teamId: currentTeam?.id || null,
      });
      setShowAddModal(false);
      setFormData({
        name: '',
        email: '',
        role: 'Frontend Engineer',
        department: currentTeam?.department || 'Engineering',
        experience: 3,
        capacity: 40,
        username: '',
        password: '',
      });
      showToast(`Added ${created?.name || formData.name} to the team.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to create team member account.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveConfirm = async () => {
    if (!showRemoveModal || !currentTeam) return;
    setSubmitting(true);
    try {
      await removeTeamMember(showRemoveModal, currentTeam.id);
      setShowRemoveModal(null);
      showToast(`Removed member from ${currentTeam.name}.`, 'info');
    } catch (err) {
      showToast(err.message || 'Failed to remove member from team.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeaveReview = async (leaveId, nextStatus) => {
    setBusyLeaveId(leaveId);
    try {
      await reviewLeaveRequest(leaveId, nextStatus);
      showToast(
        `Leave request ${nextStatus.toLowerCase()}.`,
        nextStatus === 'Approved' ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err.message || 'Failed to review leave request.', 'error');
    } finally {
      setBusyLeaveId(null);
    }
  };

  const leaveBadge = (status) => {
    if (status === 'Approved') return 'badge-success';
    if (status === 'Rejected') return 'badge-danger';
    return 'badge-warning';
  };

  return (
    <div className="my-team-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Team — {currentTeam?.name || 'No Team'}</h1>
          <p className="page-header-subtitle">
            Manage team members, availability, and team leave requests.
          </p>
        </div>
        {canManageTeam && currentTeam && (
          <button type="button" className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            + Add Team Member
          </button>
        )}
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="section-heading">Active Team Members ({activeMembers.length})</h2>
        <div className="grid-3">
          {activeMembers.map((emp) => {
            const empTasks = tasks.filter((t) => t.assignedTo === emp.id);
            const isLead = emp.id === currentTeam?.lead;
            return (
              <div key={emp.id} className="card member-card">
                <div className="member-card-header">
                  <Avatar src={emp.avatar} name={emp.name} size="lg" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15, color: 'var(--text-primary)' }}>
                        {emp.name}
                      </strong>
                      {isLead && <span className="badge badge-primary">Lead</span>}
                      {emp.leaveStatus === 'On Leave' && (
                        <span className="badge badge-warning">On Leave</span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{emp.title}</div>
                  </div>
                </div>

                <WorkloadBar value={emp.workload} small />

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {(emp.skills || []).slice(0, 4).map((s) => (
                    <span key={s.name} className="skill-chip">
                      {s.name} ({s.proficiency}%)
                    </span>
                  ))}
                </div>

                <div className="member-card-footer">
                  <span>
                    Rating: <strong>{emp.performance?.rating || 4.5}</strong>
                  </span>
                  <span>
                    Active Tasks: <strong>{empTasks.length}</strong>
                  </span>
                </div>

                {canManageTeam && !isLead && (
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    style={{ width: '100%' }}
                    onClick={() => setShowRemoveModal(emp.id)}
                  >
                    Remove From Team
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {teamLeaves.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
          <h2 className="section-heading">Team Leave Requests ({teamLeaves.length})</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>Dates</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {teamLeaves.map((lv) => {
                  const isSelf = lv.employeeId === currentEmpId;
                  const canReview = canManageTeam && !isSelf && lv.status === 'Pending';
                  const isBusy = busyLeaveId === lv.id;
                  return (
                    <tr key={lv.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {lv.employeeName || lv.employeeId}
                      </td>
                      <td>{lv.leaveType}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                        {lv.startDate} → {lv.endDate}
                      </td>
                      <td>{lv.reason || '—'}</td>
                      <td>
                        <span className={`badge ${leaveBadge(lv.status)}`}>{lv.status}</span>
                      </td>
                      <td>
                        {canReview ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={isBusy}
                              onClick={() => handleLeaveReview(lv.id, 'Approved')}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={isBusy}
                              onClick={() => handleLeaveReview(lv.id, 'Rejected')}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {isSelf && lv.status === 'Pending'
                              ? 'Pending Manager'
                              : lv.reviewerName
                                ? `By ${lv.reviewerName}`
                                : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {inactiveMembers.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
          <h2 className="section-heading" style={{ color: 'var(--text-secondary)' }}>
            Inactive / Archived Members ({inactiveMembers.length})
          </h2>
          <div className="grid-3">
            {inactiveMembers.map((emp) => (
              <div key={emp.id} className="card member-card" style={{ background: 'var(--bg-muted)' }}>
                <div className="member-card-header">
                  <Avatar src={emp.avatar} name={emp.name} size="lg" />
                  <div>
                    <strong style={{ fontSize: 14 }}>{emp.name}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Former {emp.title}
                    </div>
                    <span className="badge badge-danger" style={{ marginTop: 4 }}>
                      Deactivated
                    </span>
                  </div>
                </div>
                <div className="member-card-footer">
                  <span>
                    Completed: <strong>{emp.completedTasks || 0} tasks</strong>
                  </span>
                  <span>Access disabled</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {showAddModal && (
        <div className="overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="section-heading">Add Team Member</h2>
              <button type="button" className="icon-btn" onClick={() => setShowAddModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="view-toggle" style={{ marginBottom: 14 }}>
              <button
                type="button"
                className={`toggle-btn ${addMode === 'existing' ? 'active' : ''}`}
                onClick={() => setAddMode('existing')}
              >
                Existing Employee
              </button>
              <button
                type="button"
                className={`toggle-btn ${addMode === 'new' ? 'active' : ''}`}
                onClick={() => setAddMode('new')}
              >
                Create Account
              </button>
            </div>

            {addMode === 'existing' ? (
              <form onSubmit={handleAssignExisting} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="input-group">
                  <label className="input-label">Select Employee</label>
                  <select
                    className="select-field"
                    value={selectedExistingId}
                    onChange={(e) => setSelectedExistingId(e.target.value)}
                    required
                  >
                    <option value="">Choose an employee...</option>
                    {availableToAssign.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} — {emp.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting || !selectedExistingId}>
                    {submitting ? 'Adding...' : 'Add to Team'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-section-label">Personal Information</div>
                <div className="form-row-2">
                  <div className="input-group">
                    <label className="input-label">Full Name</label>
                    <input
                      className="input-field"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Email</label>
                    <input
                      type="email"
                      className="input-field"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-section-label">Professional Information</div>
                <div className="form-row-2">
                  <div className="input-group">
                    <label className="input-label">Role</label>
                    <input
                      className="input-field"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Department</label>
                    <select
                      className="select-field"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="input-group">
                    <label className="input-label">Experience (years)</label>
                    <input
                      type="number"
                      min={0}
                      className="input-field"
                      value={formData.experience}
                      onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Capacity (hrs/week)</label>
                    <input
                      type="number"
                      min={8}
                      max={60}
                      className="input-field"
                      value={formData.capacity}
                      onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-section-label">Account Credentials</div>
                <div className="form-row-2">
                  <div className="input-group">
                    <label className="input-label">Username (optional)</label>
                    <input
                      className="input-field"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Temp Password (min 6 chars)</label>
                    <input
                      type="password"
                      minLength={6}
                      className="input-field"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Creating...' : 'Create Member'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {showRemoveModal && (
        <div className="overlay" onClick={() => setShowRemoveModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2 className="section-heading" style={{ color: 'var(--danger)' }}>
                Remove Member From Team?
              </h2>
              <button type="button" className="icon-btn" onClick={() => setShowRemoveModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Removing <strong>{employees.find((e) => e.id === showRemoveModal)?.name}</strong> will
              unlink them from <strong>{currentTeam?.name}</strong> while preserving their account and
              historical tasks.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowRemoveModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={submitting}
                onClick={handleRemoveConfirm}
              >
                {submitting ? 'Removing...' : 'Remove From Team'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}