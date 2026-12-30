import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { DEPARTMENTS } from '../../types/constants';
import { Avatar, WorkloadBar, ProficiencyLabel, EmptyState } from '../../components/ui/FlatUI';
import './ManagerDashboard.css';

export default function EmployeesList() {
  const {
    employees,
    teams,
    tasks,
    leaves,
    workingCalendar,
    addEmployee,
    reviewLeaveRequest,
    deleteLeaveRequest,
  } = useApp();
  const { showToast } = useToast();

  const [tab, setTab] = useState('directory');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('table');
  const [drawerEmpId, setDrawerEmpId] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyLeaveId, setBusyLeaveId] = useState(null);

  const [newEmp, setNewEmp] = useState({
    name: '',
    email: '',
    password: '',
    title: 'Software Engineer',
    department: 'Engineering',
    teamId: '',
    capacity: 40,
  });

  const activeEmployees = employees.filter((e) => e.status !== 'deactivated');
  const drawerEmp = drawerEmpId ? employees.find((e) => e.id === drawerEmpId) : null;
  const pendingLeavesCount = leaves.filter((l) => l.status === 'Pending').length;

  const filtered = activeEmployees.filter((e) => {
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      e.name.toLowerCase().includes(q) ||
      (e.title || '').toLowerCase().includes(q) ||
      (e.skills || []).some((s) => s.name.toLowerCase().includes(q));
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'available' && e.workload < 50) ||
      (statusFilter === 'moderate' && e.workload >= 50 && e.workload <= 80) ||
      (statusFilter === 'overloaded' && e.workload > 80);
    return matchesSearch && matchesStatus;
  });

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await addEmployee({
        name: newEmp.name.trim(),
        email: newEmp.email.trim(),
        password: newEmp.password,
        role: 'employee',
        title: newEmp.title.trim() || 'Software Engineer',
        department: newEmp.department,
        teamId: newEmp.teamId || null,
        capacity: Number(newEmp.capacity) || 40,
      });
      showToast(`Added ${created?.name || newEmp.name} to the directory.`, 'success');
      setAddOpen(false);
      setNewEmp({
        name: '',
        email: '',
        password: '',
        title: 'Software Engineer',
        department: 'Engineering',
        teamId: '',
        capacity: 40,
      });
    } catch (err) {
      showToast(err.message || 'Failed to add employee.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeaveReview = async (leaveId, nextStatus) => {
    setBusyLeaveId(leaveId);
    try {
      await reviewLeaveRequest(leaveId, nextStatus);
      showToast(`Leave request ${nextStatus.toLowerCase()}.`, nextStatus === 'Approved' ? 'success' : 'info');
    } catch (err) {
      showToast(err.message || 'Failed to review leave request.', 'error');
    } finally {
      setBusyLeaveId(null);
    }
  };

  const handleLeaveDelete = async (leaveId) => {
    setBusyLeaveId(leaveId);
    try {
      await deleteLeaveRequest(leaveId);
      showToast('Leave request removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete leave request.', 'error');
    } finally {
      setBusyLeaveId(null);
    }
  };

  const leaveBadge = (status) => {
    if (status === 'Approved') return 'badge-success';
    if (status === 'Rejected') return 'badge-danger';
    return 'badge-warning';
  };

  const workDaysLabel =
    workingCalendar?.workDays?.length > 0
      ? workingCalendar.workDays.join(', ')
      : 'Mon–Fri';

  return (
    <div className="manager-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Employees &amp; Skills Directory</h1>
          <p className="page-header-subtitle">
            Browse verified skills, working hours, leave requests, and current capacity.
          </p>
        </div>
        {tab === 'directory' && (
          <div className="page-header-actions">
            <div className="view-toggle">
              <button
                type="button"
                className={`toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                Table
              </button>
              <button
                type="button"
                className={`toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                Grid
              </button>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setAddOpen(true)}>
              + Add Employee
            </button>
          </div>
        )}
      </div>

      <div className="flat-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'directory'}
          className={`flat-tab ${tab === 'directory' ? 'active' : ''}`}
          onClick={() => setTab('directory')}
        >
          Directory ({activeEmployees.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'leaves'}
          className={`flat-tab ${tab === 'leaves' ? 'active' : ''}`}
          onClick={() => setTab('leaves')}
        >
          Leave Requests ({pendingLeavesCount} pending)
        </button>
      </div>

      {tab === 'directory' ? (
        <>
          <div
            className="card"
            style={{
              padding: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div className="search-box">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--text-muted)' }}>
                search
              </span>
              <input
                type="text"
                placeholder="Search by name or skill..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="filter-pills">
              {[
                { key: 'all', label: 'All' },
                { key: 'available', label: 'Available (<50%)' },
                { key: 'moderate', label: 'Moderate (50–80%)' },
                { key: 'overloaded', label: 'Overloaded (>80%)' },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className={`filter-pill ${statusFilter === p.key ? 'active' : ''}`}
                  onClick={() => setStatusFilter(p.key)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon="groups"
              title="No matching employees"
              description="Try clearing your search term or switching workload filters."
              actionLabel="Show All"
              onAction={() => {
                setSearch('');
                setStatusFilter('all');
              }}
            />
          ) : viewMode === 'table' ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Verified Skills</th>
                    <th style={{ minWidth: 150 }}>Current Workload</th>
                    <th>Working Hours</th>
                    <th>Leave Status</th>
                    <th>Completed</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((emp) => (
                    <tr key={emp.id}>
                      <td>
                        <div className="user-pill">
                          <Avatar src={emp.avatar} name={emp.name} size="md" />
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {emp.name}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {emp.title} · {emp.department}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {(emp.skills || []).slice(0, 3).map((s) => (
                            <span key={s.name} className="skill-chip">
                              {s.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <WorkloadBar value={emp.workload} small />
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>{emp.capacity || 40}h/week</td>
                      <td>
                        <span
                          className={`badge ${emp.leaveStatus === 'On Leave' ? 'badge-warning' : 'badge-success'
                            }`}
                        >
                          {emp.leaveStatus || 'Active'}
                        </span>
                      </td>
                      <td>{emp.completedTasks || 0}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setDrawerEmpId(emp.id)}
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid-3">
              {filtered.map((emp) => (
                <div key={emp.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <Avatar src={emp.avatar} name={emp.name} size="lg" />
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{emp.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{emp.title}</div>
                    </div>
                  </div>
                  <WorkloadBar value={emp.workload} small />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(emp.skills || []).slice(0, 4).map((s) => (
                      <span key={s.name} className="skill-chip">
                        {s.name}
                      </span>
                    ))}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      paddingTop: 10,
                      borderTop: '1px solid var(--border-default)',
                    }}
                  >
                    <span>{emp.capacity || 40}h/week</span>
                    <span>{emp.completedTasks || 0} completed</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setDrawerEmpId(emp.id)}
                  >
                    View Profile
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : leaves.length === 0 ? (
        <EmptyState
          icon="event_busy"
          title="No leave requests yet"
          description="Submitted employee leave requests will appear here for review."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Type</th>
                <th>Dates</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaves.map((lv) => {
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
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {lv.status !== 'Approved' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleLeaveReview(lv.id, 'Approved')}
                          >
                            Approve
                          </button>
                        )}
                        {lv.status !== 'Rejected' && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy}
                            onClick={() => handleLeaveReview(lv.id, 'Rejected')}
                          >
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          disabled={isBusy}
                          onClick={() => handleLeaveDelete(lv.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Slide-Over Employee Detail Drawer */}
      {drawerEmp && (
        <div className="drawer-overlay" onClick={() => setDrawerEmpId(null)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div className="user-pill">
                <Avatar src={drawerEmp.avatar} name={drawerEmp.name} size="md" />
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{drawerEmp.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{drawerEmp.title}</div>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDrawerEmpId(null)}
                aria-label="Close drawer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="drawer-body">
              <div className="grid-2">
                <div className="card-muted" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>On-Time Rate</div>
                  <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>
                    {drawerEmp.performance?.timeliness || 85}%
                  </div>
                </div>
                <div className="card-muted" style={{ padding: 12 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Current Load</div>
                  <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>
                    {drawerEmp.workload}%
                  </div>
                </div>
              </div>

              <div>
                <h3 className="card-title" style={{ marginBottom: 8 }}>
                  Verified Skills &amp; Proficiency
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(drawerEmp.skills || []).length > 0 ? (
                    (drawerEmp.skills || []).map((s) => (
                      <div
                        key={s.name}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 10px',
                          border: '1px solid var(--border-default)',
                          borderRadius: 6,
                        }}
                      >
                        <span style={{ fontWeight: 500 }}>{s.name}</span>
                        <span className="badge badge-primary">
                          {ProficiencyLabel(s.proficiency)} ({s.proficiency}%)
                        </span>
                      </div>
                    ))
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      No skills recorded yet.
                    </span>
                  )}
                </div>
              </div>

              <div>
                <h3 className="card-title" style={{ marginBottom: 8 }}>
                  Current Assigned Tasks
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {tasks.filter((t) => t.assignedTo === drawerEmp.id).length > 0 ? (
                    tasks
                      .filter((t) => t.assignedTo === drawerEmp.id)
                      .map((t) => (
                        <div
                          key={t.id}
                          style={{
                            padding: '8px 10px',
                            border: '1px solid var(--border-default)',
                            borderRadius: 6,
                            fontSize: 13,
                          }}
                        >
                          <div style={{ fontWeight: 600 }}>{t.title}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {t.status} · Due {t.deadline || 'TBD'}
                          </div>
                        </div>
                      ))
                  ) : (
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      No tasks currently assigned.
                    </span>
                  )}
                </div>
              </div>

              <div className="card-muted" style={{ padding: 12 }}>
                <h3 className="card-title" style={{ marginBottom: 4 }}>
                  Availability Summary
                </h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  Schedule: {drawerEmp.capacity || 40}h/week ({workDaysLabel}) · Status:{' '}
                  {drawerEmp.leaveStatus || 'Active'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {addOpen && (
        <div className="overlay" onClick={() => setAddOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="section-heading">Add Employee</h3>
              <button type="button" className="icon-btn" onClick={() => setAddOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Full Name</label>
                  <input
                    className="input-field"
                    value={newEmp.name}
                    onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Email</label>
                  <input
                    type="email"
                    className="input-field"
                    value={newEmp.email}
                    onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="input-group">
                <label className="input-label">Temporary Password (min 6 characters)</label>
                <input
                  type="password"
                  className="input-field"
                  minLength={6}
                  value={newEmp.password}
                  onChange={(e) => setNewEmp({ ...newEmp, password: e.target.value })}
                  required
                />
              </div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Role / Title</label>
                  <input
                    className="input-field"
                    value={newEmp.title}
                    onChange={(e) => setNewEmp({ ...newEmp, title: e.target.value })}
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Department</label>
                  <select
                    className="select-field"
                    value={newEmp.department}
                    onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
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
                  <label className="input-label">Team (optional)</label>
                  <select
                    className="select-field"
                    value={newEmp.teamId}
                    onChange={(e) => setNewEmp({ ...newEmp, teamId: e.target.value })}
                  >
                    <option value="">No team</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Working Hours / Week</label>
                  <input
                    type="number"
                    className="input-field"
                    min={8}
                    max={60}
                    value={newEmp.capacity}
                    onChange={(e) => setNewEmp({ ...newEmp, capacity: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setAddOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}