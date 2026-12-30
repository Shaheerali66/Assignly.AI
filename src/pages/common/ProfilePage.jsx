import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { ROLES, ROLE_LABELS } from '../../types/constants';
import { Avatar, ProficiencyLabel } from '../../components/ui/FlatUI';

export default function ProfilePage() {
  const { user } = useAuth();
  const {
    leaves,
    getEmployeeById,
    getCurrentEmployeeId,
    updateEmployeeProfile,
    createLeaveRequest,
    deleteLeaveRequest,
  } = useApp();
  const { showToast } = useToast();

  const employeeId = user?.employeeId || getCurrentEmployeeId(user?.id);
  const employee = employeeId ? getEmployeeById(employeeId) : null;
  const isEmployee = user?.role === ROLES.EMPLOYEE;

  const [workingHours, setWorkingHours] = useState(40);
  const [leaveStatus, setLeaveStatus] = useState('Active');
  const [saving, setSaving] = useState(false);

  const [leaveForm, setLeaveForm] = useState({
    startDate: '',
    endDate: '',
    leaveType: 'Casual',
    reason: '',
  });
  const [submittingLeave, setSubmittingLeave] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    if (!employee) return;
    setWorkingHours(employee.capacity || 40);
    setLeaveStatus(employee.leaveStatus || 'Active');
  }, [employee]);

  const myLeaves = employeeId
    ? leaves.filter((l) => l.employeeId === employeeId)
    : [];

  const handleSave = async (e) => {
    e.preventDefault();
    if (!employee) return;
    setSaving(true);
    try {
      await updateEmployeeProfile(employee.id, {
        capacity: Number(workingHours) || 40,
        leaveStatus,
      });
      showToast('Availability settings saved.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save availability settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    if (!leaveForm.startDate || !leaveForm.endDate) return;
    setSubmittingLeave(true);
    try {
      await createLeaveRequest({
        employeeId,
        startDate: leaveForm.startDate,
        endDate: leaveForm.endDate,
        leaveType: leaveForm.leaveType,
        reason: leaveForm.reason,
      });
      setLeaveForm({ startDate: '', endDate: '', leaveType: 'Casual', reason: '' });
      showToast('Leave request submitted.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to submit leave request.', 'error');
    } finally {
      setSubmittingLeave(false);
    }
  };

  const handleCancelLeave = async (leaveId) => {
    setCancellingId(leaveId);
    try {
      await deleteLeaveRequest(leaveId);
      showToast('Leave request cancelled.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to cancel leave request.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const leaveBadge = (status) => {
    if (status === 'Approved') return 'badge-success';
    if (status === 'Rejected') return 'badge-danger';
    return 'badge-warning';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760 }}>
      <div>
        <h1 className="page-title">{isEmployee ? 'My Profile & Availability' : 'User Profile'}</h1>
        <p className="page-header-subtitle">
          {employee
            ? 'Keep your working hours and leave requests updated for accurate task matching.'
            : 'Account information and role details.'}
        </p>
      </div>

      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Avatar src={user?.avatar} name={user?.name} size="xl" />
        <div>
          <h2 className="section-heading">{user?.name}</h2>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            {user?.title} · {user?.department || 'Engineering'}
          </div>
          <span className="badge badge-primary" style={{ marginTop: 6 }}>
            {ROLE_LABELS[user?.role] || user?.role}
          </span>
        </div>
      </div>

      <form onSubmit={handleSave} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-row-2">
          <div className="input-group">
            <label className="input-label">Full Name</label>
            <input type="text" className="input-field" value={user?.name || ''} readOnly />
          </div>
          <div className="input-group">
            <label className="input-label">Email Address</label>
            <input type="email" className="input-field" value={user?.email || ''} readOnly />
          </div>
        </div>

        {employee && (
          <>
            <div className="input-group">
              <label className="input-label">Verified Skills</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(employee.skills || []).length > 0 ? (
                  (employee.skills || []).map((s) => (
                    <span key={s.name} className="skill-chip skill-chip-primary">
                      {s.name} · {ProficiencyLabel(s.proficiency)} ({s.proficiency}%)
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                    No skills assigned yet.
                  </span>
                )}
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                Skill updates are managed by an Admin or Manager.
              </span>
            </div>

            <div className="form-row-2">
              <div className="input-group">
                <label className="input-label">Working Hours / Week</label>
                <input
                  type="number"
                  className="input-field"
                  min={8}
                  max={60}
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label className="input-label">Availability Status</label>
                <select
                  className="select-field"
                  value={leaveStatus}
                  onChange={(e) => setLeaveStatus(e.target.value)}
                >
                  <option value="Active">Active / Available</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Limited">Limited Availability</option>
                </select>
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Availability'}
              </button>
            </div>
          </>
        )}
      </form>

      {employee && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="section-heading">Leave Requests</h2>
          <form onSubmit={handleSubmitLeave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-row-2">
              <div className="input-group">
                <label className="input-label">Start Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={leaveForm.startDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label className="input-label">End Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={leaveForm.endDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="form-row-2">
              <div className="input-group">
                <label className="input-label">Leave Type</label>
                <select
                  className="select-field"
                  value={leaveForm.leaveType}
                  onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                >
                  <option value="Casual">Casual</option>
                  <option value="Sick">Sick</option>
                  <option value="Annual">Annual</option>
                  <option value="Emergency">Emergency</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Reason (optional)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Short reason..."
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                />
              </div>
            </div>
            <div>
              <button type="submit" className="btn btn-secondary" disabled={submittingLeave}>
                {submittingLeave ? 'Submitting...' : 'Submit Leave Request'}
              </button>
            </div>
          </form>

          {myLeaves.length > 0 && (
            <div className="table-wrap">
              <table className="data-table" style={{ minWidth: 420 }}>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myLeaves.map((lv) => (
                    <tr key={lv.id}>
                      <td>{lv.leaveType}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}>
                        {lv.startDate} → {lv.endDate}
                      </td>
                      <td>
                        <span className={`badge ${leaveBadge(lv.status)}`}>{lv.status}</span>
                      </td>
                      <td>
                        {lv.status === 'Pending' ? (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={cancellingId === lv.id}
                            onClick={() => handleCancelLeave(lv.id)}
                          >
                            Cancel
                          </button>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {lv.reviewerName ? `Reviewed by ${lv.reviewerName}` : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}