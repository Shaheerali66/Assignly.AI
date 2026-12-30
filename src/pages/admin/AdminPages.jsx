import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { onRealtimeEvent } from '../../services/realtime';
import { DEPARTMENTS, ROLES, ROLE_LABELS } from '../../types/constants';
import { Avatar, EmptyState } from '../../components/ui/FlatUI';

/* ─── Admin Overview ─── */
export function AdminDashboard() {
  const { employees, teams, skillCategories, workingCalendar } = useApp();
  const { showToast } = useToast();
  const [userCount, setUserCount] = useState(0);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);

  const loadOverviewData = useCallback(async () => {
    try {
      const [usersData, logsData] = await Promise.all([
        api.get('/api/users'),
        api.get('/api/audit-logs?limit=5').catch(() => []),
      ]);
      setUserCount(Array.isArray(usersData) ? usersData.length : 0);
      setAuditLogs(Array.isArray(logsData) ? logsData : []);
    } catch (err) {
      showToast(err.message || 'Failed to load admin overview data.', 'error');
    } finally {
      setLoadingStats(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadOverviewData();
    return onRealtimeEvent((event) => {
      if (
        event.startsWith('employee.') ||
        event.startsWith('team.') ||
        event.startsWith('task.') ||
        event.startsWith('skills.') ||
        event.startsWith('project.') ||
        event === 'settings.updated'
      ) {
        loadOverviewData();
      }
    });
  }, [loadOverviewData]);

  const realCategoryCount = skillCategories.filter((c) => !c.virtual).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Overview</h1>
          <p className="page-header-subtitle">
            Manage users, roles, departments, standard skill tags, and working calendars.
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Registered Users</span>
          <div className="kpi-value">{loadingStats ? '—' : userCount}</div>
          <Link to="/admin/users" style={{ fontSize: 12, color: 'var(--primary)' }}>
            Manage roles →
          </Link>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Teams &amp; Departments</span>
          <div className="kpi-value">{teams.length}</div>
          <Link to="/admin/teams" style={{ fontSize: 12, color: 'var(--primary)' }}>
            Manage teams →
          </Link>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Skill Categories</span>
          <div className="kpi-value">{realCategoryCount}</div>
          <Link to="/admin/skills" style={{ fontSize: 12, color: 'var(--primary)' }}>
            Manage skills →
          </Link>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Standard Hours / Day</span>
          <div className="kpi-value">{workingCalendar.hoursPerDay}h</div>
          <Link to="/admin/calendars" style={{ fontSize: 12, color: 'var(--primary)' }}>
            Edit calendar →
          </Link>
        </div>
      </div>

      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="section-heading">Active Workforce Summary</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {employees.filter((e) => e.status !== 'deactivated').length} active employees across{' '}
            {DEPARTMENTS.length} configured department labels.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <Link to="/admin/users" className="btn btn-primary btn-sm">
              Users &amp; Roles
            </Link>
            <Link to="/admin/teams" className="btn btn-secondary btn-sm">
              Teams
            </Link>
            <Link to="/admin/skills" className="btn btn-secondary btn-sm">
              Skill Tags
            </Link>
            <Link to="/admin/calendars" className="btn btn-secondary btn-sm">
              Calendars
            </Link>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="section-heading">Upcoming Holidays</h2>
          {(workingCalendar.holidays || []).slice(0, 4).map((h) => (
            <div
              key={h.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 13,
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-default)',
              }}
            >
              <span style={{ fontWeight: 500 }}>{h.name}</span>
              <span style={{ color: 'var(--text-muted)' }}>{h.date}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="section-heading">Recent Audit Logs</h2>
        {auditLogs.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No recent audit entries yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Actor</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{log.action}</td>
                    <td>
                      {log.entityType}
                      {log.entityId ? ` · ${log.entityId}` : ''}
                    </td>
                    <td>{log.actorName || log.actorEmail || log.actorUserId}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Users & Roles ─── */
export function AdminUsers() {
  const { teams, refreshEmployeesAndTeams } = useApp();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: ROLES.EMPLOYEE,
    department: 'Engineering',
    title: 'Engineer',
    teamId: '',
  });

  const loadUsers = useCallback(async () => {
    try {
      const data = await api.get('/api/users');
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast(err.message || 'Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadUsers();
    return onRealtimeEvent((event) => {
      if (event.startsWith('employee.')) {
        loadUsers();
      }
    });
  }, [loadUsers]);

  const handleRoleChange = async (id, role) => {
    try {
      const updated = await api.patch(`/api/users/${id}`, { role });
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      await refreshEmployeesAndTeams();
      showToast(`Updated role to ${ROLE_LABELS[role] || role}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update role.', 'error');
    }
  };

  const handleToggleStatus = async (userItem) => {
    const nextStatus =
      userItem.status === 'active' ? 'deactivated' : 'active';
    try {
      const updated = await api.patch(`/api/users/${userItem.id}`, {
        status: nextStatus,
      });
      setUsers((prev) => prev.map((u) => (u.id === userItem.id ? updated : u)));
      await refreshEmployeesAndTeams();
      showToast(
        `${userItem.name} is now ${nextStatus}.`,
        nextStatus === 'active' ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err.message || 'Failed to update account status.', 'error');
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await api.post('/api/users', {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        department: form.department,
        title: form.title.trim() || 'Member',
        teamId: form.teamId || null,
      });
      setUsers((prev) => [created, ...prev.filter((u) => u.id !== created.id)]);
      await refreshEmployeesAndTeams();
      setModalOpen(false);
      setForm({
        name: '',
        email: '',
        password: '',
        role: ROLES.EMPLOYEE,
        department: 'Engineering',
        title: 'Engineer',
        teamId: '',
      });
      showToast(`Added user ${created.name}.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to create user.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.del(`/api/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      await refreshEmployeesAndTeams();
      showToast('User removed from database.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to remove user.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users &amp; Roles</h1>
          <p className="page-header-subtitle">
            Add users, manage role assignments, and activate or deactivate accounts.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Add User
        </button>
      </div>

      {loading ? (
        <div className="card">Loading users...</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const isActive = u.status === 'active';
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="user-pill">
                        <Avatar src={u.avatar} name={u.name} size="sm" />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {u.name}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.title}</div>
                        </div>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.department || '—'}</td>
                    <td>
                      <select
                        className="select-field"
                        style={{ width: 150 }}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      >
                        <option value={ROLES.MANAGER}>Manager</option>
                        <option value={ROLES.TEAM_LEAD}>Team Lead</option>
                        <option value={ROLES.EMPLOYEE}>Employee</option>
                        <option value={ROLES.ADMIN}>Admin</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${isActive ? 'btn-secondary' : 'btn-primary'}`}
                        disabled={isSelf}
                        title={isSelf ? 'You cannot deactivate your own account' : 'Toggle status'}
                        onClick={() => handleToggleStatus(u)}
                      >
                        {isActive ? 'Active' : 'Deactivated'}
                      </button>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        disabled={isSelf}
                        title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
                        onClick={() => handleDelete(u.id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="section-heading">Add User</h3>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="input-group">
                <label className="input-label">Full Name</label>
                <input
                  className="input-field"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label className="input-label">Email</label>
                <input
                  type="email"
                  className="input-field"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label className="input-label">Temporary Password (min 6 chars)</label>
                <input
                  type="password"
                  className="input-field"
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Role</label>
                  <select
                    className="select-field"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option value={ROLES.MANAGER}>Manager</option>
                    <option value={ROLES.TEAM_LEAD}>Team Lead</option>
                    <option value={ROLES.EMPLOYEE}>Employee</option>
                    <option value={ROLES.ADMIN}>Admin</option>
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Department</label>
                  <select
                    className="select-field"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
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
                  <label className="input-label">Title</label>
                  <input
                    className="input-field"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Team (optional)</label>
                  <select
                    className="select-field"
                    value={form.teamId}
                    onChange={(e) => setForm({ ...form, teamId: e.target.value })}
                  >
                    <option value="">No team</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Teams & Departments ─── */
export function AdminTeams() {
  const { teams, employees, addTeam, deleteTeam } = useApp();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [leadEmployeeId, setLeadEmployeeId] = useState('');

  const activeEmployees = employees.filter((e) => e.status !== 'deactivated');

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await addTeam({
        name: trimmed,
        department,
        leadEmployeeId: leadEmployeeId || null,
        memberIds: [],
      });
      setName('');
      setLeadEmployeeId('');
      showToast(`Team "${trimmed}" created.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to create team.', 'error');
    }
  };

  const handleDelete = async (teamId) => {
    try {
      await deleteTeam(teamId);
      showToast('Team deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete team.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="page-title">Teams &amp; Departments</h1>
        <p className="page-header-subtitle">Create or remove team units across departments.</p>
      </div>

      <form
        onSubmit={handleAdd}
        className="card"
        style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}
      >
        <div className="input-group" style={{ flex: 1, minWidth: 200 }}>
          <label className="input-label">Team Name</label>
          <input
            className="input-field"
            placeholder="e.g. Mobile App Team"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="input-group" style={{ width: 180 }}>
          <label className="input-label">Department</label>
          <select
            className="select-field"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <div className="input-group" style={{ width: 200 }}>
          <label className="input-label">Team Lead (optional)</label>
          <select
            className="select-field"
            value={leadEmployeeId}
            onChange={(e) => setLeadEmployeeId(e.target.value)}
          >
            <option value="">Unassigned</option>
            {activeEmployees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-primary">
          + Add Team
        </button>
      </form>

      {teams.length === 0 ? (
        <EmptyState icon="groups" title="No teams created" description="Add your first team above." />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Team Name</th>
                <th>Department</th>
                <th>Lead</th>
                <th>Members</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((t) => {
                const lead = employees.find((e) => e.id === t.lead);
                return (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t.name}</td>
                    <td>{t.department}</td>
                    <td>{lead?.name || 'Unassigned'}</td>
                    <td>{t.members?.length || 0}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(t.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ─── Skill Categories ─── */
export function AdminSkills() {
  const {
    skillCategories,
    skills,
    createSkillCategory,
    deleteSkillCategory,
    createSkill,
    deleteSkill,
  } = useApp();
  const { showToast } = useToast();
  const [newCat, setNewCat] = useState('');
  const [tagDrafts, setTagDrafts] = useState({});

  const addCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCat.trim();
    if (!trimmed) return;
    try {
      await createSkillCategory(trimmed);
      setNewCat('');
      showToast('Skill category added.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to add skill category.', 'error');
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await deleteSkillCategory(id);
      showToast('Category removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete category.', 'error');
    }
  };

  const addTag = async (e, catId) => {
    e.preventDefault();
    const tag = (tagDrafts[catId] || '').trim();
    if (!tag) return;
    try {
      await createSkill(tag, catId);
      setTagDrafts((prev) => ({ ...prev, [catId]: '' }));
      showToast(`Skill "${tag}" added.`, 'success');
    } catch (err) {
      showToast(err.message || 'Failed to add skill tag.', 'error');
    }
  };

  const removeTag = async (cat, tag) => {
    const skillObj =
      (cat.skillItems || []).find((s) => s.name === tag) ||
      skills.find((s) => s.name === tag);
    if (!skillObj) {
      showToast('Skill ID not found.', 'error');
      return;
    }
    try {
      await deleteSkill(skillObj.id);
      showToast(`Skill "${tag}" removed.`, 'info');
    } catch (err) {
      showToast(err.message || 'Failed to remove skill tag.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="page-title">Skill Categories</h1>
        <p className="page-header-subtitle">
          Standardize skill tags used for task extraction and candidate matching.
        </p>
      </div>

      <form onSubmit={addCategory} className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          className="input-field"
          style={{ flex: 1, minWidth: 220 }}
          placeholder="New category name (e.g. Mobile Development)"
          value={newCat}
          onChange={(e) => setNewCat(e.target.value)}
          required
        />
        <button type="submit" className="btn btn-primary">
          + Add Category
        </button>
      </form>

      {skillCategories.length === 0 ? (
        <EmptyState
          icon="psychology"
          title="No skill categories yet"
          description="Create your first skill category above."
        />
      ) : (
        <div className="grid-2">
          {skillCategories.map((cat) => (
            <div key={cat.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 className="card-title">{cat.name}</h2>
                {!cat.virtual && (
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => handleDeleteCategory(cat.id)}
                    style={{ color: 'var(--danger)' }}
                    title="Delete category"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                      delete
                    </span>
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {(cat.skills || []).map((tag) => (
                  <span key={tag} className="skill-chip">
                    {tag}
                    <button
                      type="button"
                      className="skill-chip-remove"
                      onClick={() => removeTag(cat, tag)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <form onSubmit={(e) => addTag(e, cat.id)} style={{ display: 'flex', gap: 6 }}>
                <input
                  className="input-field"
                  placeholder="Add skill tag..."
                  value={tagDrafts[cat.id] || ''}
                  onChange={(e) =>
                    setTagDrafts((prev) => ({ ...prev, [cat.id]: e.target.value }))
                  }
                />
                <button type="submit" className="btn btn-secondary btn-sm">
                  Add
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Working Calendars ─── */
export function AdminCalendars() {
  const { workingCalendar, updateWorkingCalendar } = useApp();
  const { showToast } = useToast();
  const [hoursPerDay, setHoursPerDay] = useState(workingCalendar.hoursPerDay);
  const [weekendDays, setWeekendDays] = useState(workingCalendar.weekendDays || ['Sat', 'Sun']);
  const [holidayName, setHolidayName] = useState('');
  const [holidayDate, setHolidayDate] = useState('');

  useEffect(() => {
    setHoursPerDay(workingCalendar.hoursPerDay);
    setWeekendDays(workingCalendar.weekendDays || ['Sat', 'Sun']);
  }, [workingCalendar]);

  const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const toggleWeekend = (day) => {
    setWeekendDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveCalendar = async () => {
    try {
      await updateWorkingCalendar({
        ...workingCalendar,
        hoursPerDay: Number(hoursPerDay) || 8,
        weekendDays,
        workDays: allDays.filter((d) => !weekendDays.includes(d)),
      });
      showToast('Working calendar updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to save schedule.', 'error');
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    if (!holidayName.trim() || !holidayDate) return;
    try {
      await updateWorkingCalendar({
        ...workingCalendar,
        holidays: [
          ...(workingCalendar.holidays || []),
          { id: `hol-${Date.now()}`, name: holidayName.trim(), date: holidayDate },
        ],
      });
      setHolidayName('');
      setHolidayDate('');
      showToast('Holiday added.', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to add holiday.', 'error');
    }
  };

  const handleDeleteHoliday = async (id) => {
    try {
      await updateWorkingCalendar({
        ...workingCalendar,
        holidays: (workingCalendar.holidays || []).filter((h) => h.id !== id),
      });
      showToast('Holiday removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete holiday.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760 }}>
      <div>
        <h1 className="page-title">Working Calendars</h1>
        <p className="page-header-subtitle">
          Configure default working hours per day, weekend days, and company holidays.
        </p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="input-group" style={{ maxWidth: 220 }}>
          <label className="input-label">Default Working Hours / Day</label>
          <input
            type="number"
            className="input-field"
            min={4}
            max={12}
            value={hoursPerDay}
            onChange={(e) => setHoursPerDay(e.target.value)}
          />
        </div>

        <div className="input-group">
          <label className="input-label">Weekend Days (click to toggle)</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {allDays.map((day) => (
              <button
                key={day}
                type="button"
                className={`filter-pill ${weekendDays.includes(day) ? 'active' : ''}`}
                onClick={() => toggleWeekend(day)}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <div>
          <button type="button" className="btn btn-primary" onClick={handleSaveCalendar}>
            Save Schedule
          </button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="section-heading">Company Holidays</h2>
        <form onSubmit={handleAddHoliday} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            className="input-field"
            style={{ flex: 1, minWidth: 180 }}
            placeholder="Holiday name"
            value={holidayName}
            onChange={(e) => setHolidayName(e.target.value)}
            required
          />
          <input
            type="date"
            className="input-field"
            style={{ width: 170 }}
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-secondary">
            + Add Holiday
          </button>
        </form>

        <div className="table-wrap">
          <table className="data-table" style={{ minWidth: 360 }}>
            <thead>
              <tr>
                <th>Holiday</th>
                <th>Date</th>
                <th style={{ width: 80 }}>Remove</th>
              </tr>
            </thead>
            <tbody>
              {(workingCalendar.holidays || []).map((h) => (
                <tr key={h.id}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{h.name}</td>
                  <td>{h.date}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ color: 'var(--danger)' }}
                      onClick={() => handleDeleteHoliday(h.id)}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                        delete
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}