import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { mockUsers } from '../../data/mockData';
import { DEPARTMENTS, ROLES, ROLE_LABELS } from '../../types/constants';
import { Avatar, EmptyState } from '../../components/ui/FlatUI';

/* ─── Admin Overview ─── */
export function AdminDashboard() {
  const { employees, teams, skillCategories, workingCalendar } = useApp();
  const savedUsers = JSON.parse(localStorage.getItem('assignly_dynamic_users') || 'null') || mockUsers;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Overview</h1>
          <p className="page-header-subtitle">Manage users, roles, departments, standard skill tags, and working calendars.</p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Registered Users</span>
          <div className="kpi-value">{savedUsers.length}</div>
          <Link to="/admin/users" style={{ fontSize: 12, color: 'var(--primary)' }}>Manage roles →</Link>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Teams &amp; Departments</span>
          <div className="kpi-value">{teams.length}</div>
          <Link to="/admin/teams" style={{ fontSize: 12, color: 'var(--primary)' }}>Manage teams →</Link>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Skill Categories</span>
          <div className="kpi-value">{skillCategories.length}</div>
          <Link to="/admin/skills" style={{ fontSize: 12, color: 'var(--primary)' }}>Manage skills →</Link>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Standard Hours / Day</span>
          <div className="kpi-value">{workingCalendar.hoursPerDay}h</div>
          <Link to="/admin/calendars" style={{ fontSize: 12, color: 'var(--primary)' }}>Edit calendar →</Link>
        </div>
      </div>

      <div className="grid-2">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="section-heading">Active Workforce Summary</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {employees.filter(e => e.status !== 'deactivated').length} active employees across {DEPARTMENTS.length} configured department labels.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <Link to="/admin/users" className="btn btn-primary btn-sm">Users &amp; Roles</Link>
            <Link to="/admin/teams" className="btn btn-secondary btn-sm">Teams</Link>
            <Link to="/admin/skills" className="btn btn-secondary btn-sm">Skill Tags</Link>
            <Link to="/admin/calendars" className="btn btn-secondary btn-sm">Calendars</Link>
          </div>
        </div>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="section-heading">Upcoming Holidays</h2>
          {(workingCalendar.holidays || []).slice(0, 4).map(h => (
            <div key={h.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, paddingBottom: 6, borderBottom: '1px solid var(--border-default)' }}>
              <span style={{ fontWeight: 500 }}>{h.name}</span>
              <span style={{ color: 'var(--text-muted)' }}>{h.date}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Users & Roles ─── */
export function AdminUsers() {
  const { showToast } = useToast();
  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem('assignly_dynamic_users');
    return saved ? JSON.parse(saved) : mockUsers;
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: ROLES.EMPLOYEE, department: 'Engineering', title: 'Engineer' });

  const persistUsers = (next) => {
    setUsers(next);
    localStorage.setItem('assignly_dynamic_users', JSON.stringify(next));
  };

  const handleRoleChange = (id, role) => {
    const next = users.map(u => u.id === id ? { ...u, role } : u);
    persistUsers(next);
    showToast(`Updated role to ${ROLE_LABELS[role]}.`, 'success');
  };

  const handleAddUser = (e) => {
    e.preventDefault();
    const created = {
      id: `u-${Date.now()}`,
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      department: form.department,
      title: form.title.trim() || 'Member',
      status: 'active',
      joinDate: new Date().toISOString().split('T')[0],
    };
    persistUsers([...users, created]);
    setModalOpen(false);
    setForm({ name: '', email: '', role: ROLES.EMPLOYEE, department: 'Engineering', title: 'Engineer' });
    showToast(`Added user ${created.name}.`, 'success');
  };

  const handleDelete = (id) => {
    persistUsers(users.filter(u => u.id !== id));
    showToast('User removed from local directory.', 'info');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users &amp; Roles</h1>
          <p className="page-header-subtitle">Add users and manage role assignments (Manager, Team Lead, Employee, Admin).</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add User</button>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Department</th>
              <th>Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>
                  <div className="user-pill">
                    <Avatar src={u.avatar} name={u.name} size="sm" />
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.title}</div>
                    </div>
                  </div>
                </td>
                <td>{u.email}</td>
                <td>{u.department || '—'}</td>
                <td>
                  <select className="select-field" style={{ width: 150 }} value={u.role} onChange={e => handleRoleChange(u.id, e.target.value)}>
                    <option value={ROLES.MANAGER}>Manager</option>
                    <option value={ROLES.TEAM_LEAD}>Team Lead</option>
                    <option value={ROLES.EMPLOYEE}>Employee</option>
                    <option value={ROLES.ADMIN}>Admin</option>
                  </select>
                </td>
                <td>
                  <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(u.id)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="section-heading">Add User</h3>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="input-group">
                <label className="input-label">Full Name</label>
                <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="input-group">
                <label className="input-label">Email</label>
                <input type="email" className="input-field" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Role</label>
                  <select className="select-field" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                    <option value={ROLES.MANAGER}>Manager</option>
                    <option value={ROLES.TEAM_LEAD}>Team Lead</option>
                    <option value={ROLES.EMPLOYEE}>Employee</option>
                    <option value={ROLES.ADMIN}>Admin</option>
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Department</label>
                  <select className="select-field" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })}>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="input-group">
                <label className="input-label">Title</label>
                <input className="input-field" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create User</button>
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

  const handleAdd = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addTeam({ name: name.trim(), department, members: [] });
    setName('');
    showToast(`Team "${name.trim()}" created.`, 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="page-title">Teams &amp; Departments</h1>
        <p className="page-header-subtitle">Create or remove team units across departments.</p>
      </div>

      <form onSubmit={handleAdd} className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div className="input-group" style={{ flex: 1, minWidth: 200 }}>
          <label className="input-label">Team Name</label>
          <input className="input-field" placeholder="e.g. Mobile App Team" value={name} onChange={e => setName(e.target.value)} required />
        </div>
        <div className="input-group" style={{ width: 180 }}>
          <label className="input-label">Department</label>
          <select className="select-field" value={department} onChange={e => setDepartment(e.target.value)}>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-primary">+ Add Team</button>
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
              {teams.map(t => {
                const lead = employees.find(e => e.id === t.lead);
                return (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t.name}</td>
                    <td>{t.department}</td>
                    <td>{lead?.name || 'Unassigned'}</td>
                    <td>{t.members?.length || 0}</td>
                    <td>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => { deleteTeam(t.id); showToast('Team deleted.', 'info'); }}>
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
  const { skillCategories, updateSkillCategories } = useApp();
  const { showToast } = useToast();
  const [newCat, setNewCat] = useState('');
  const [tagDrafts, setTagDrafts] = useState({});

  const addCategory = (e) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    updateSkillCategories([...skillCategories, { id: `cat-${Date.now()}`, name: newCat.trim(), skills: [] }]);
    setNewCat('');
    showToast('Skill category added.', 'success');
  };

  const deleteCategory = (id) => {
    updateSkillCategories(skillCategories.filter(c => c.id !== id));
    showToast('Category removed.', 'info');
  };

  const addTag = (catId) => {
    const tag = (tagDrafts[catId] || '').trim();
    if (!tag) return;
    updateSkillCategories(
      skillCategories.map(c => c.id === catId && !c.skills.includes(tag) ? { ...c, skills: [...c.skills, tag] } : c)
    );
    setTagDrafts(prev => ({ ...prev, [catId]: '' }));
  };

  const removeTag = (catId, tag) => {
    updateSkillCategories(
      skillCategories.map(c => c.id === catId ? { ...c, skills: c.skills.filter(s => s !== tag) } : c)
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="page-title">Skill Categories</h1>
        <p className="page-header-subtitle">Standardize skill tags used for task extraction and candidate matching.</p>
      </div>

      <form onSubmit={addCategory} className="card" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input
          className="input-field"
          style={{ flex: 1, minWidth: 220 }}
          placeholder="New category name (e.g. Mobile Development)"
          value={newCat}
          onChange={e => setNewCat(e.target.value)}
          required
        />
        <button type="submit" className="btn btn-primary">+ Add Category</button>
      </form>

      <div className="grid-2">
        {skillCategories.map(cat => (
          <div key={cat.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="card-title">{cat.name}</h2>
              <button type="button" className="icon-btn" onClick={() => deleteCategory(cat.id)} style={{ color: 'var(--danger)' }} title="Delete category">
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {cat.skills.map(tag => (
                <span key={tag} className="skill-chip">
                  {tag}
                  <button type="button" className="skill-chip-remove" onClick={() => removeTag(cat.id, tag)}>×</button>
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input-field"
                placeholder="Add skill tag..."
                value={tagDrafts[cat.id] || ''}
                onChange={e => setTagDrafts(prev => ({ ...prev, [cat.id]: e.target.value }))}
              />
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => addTag(cat.id)}>Add</button>
            </div>
          </div>
        ))}
      </div>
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

  const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const toggleWeekend = (day) => {
    setWeekendDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
  };

  const handleSaveCalendar = () => {
    updateWorkingCalendar({
      ...workingCalendar,
      hoursPerDay: Number(hoursPerDay) || 8,
      weekendDays,
      workDays: allDays.filter(d => !weekendDays.includes(d)),
    });
    showToast('Working calendar updated.', 'success');
  };

  const handleAddHoliday = (e) => {
    e.preventDefault();
    if (!holidayName.trim() || !holidayDate) return;
    updateWorkingCalendar({
      ...workingCalendar,
      holidays: [...(workingCalendar.holidays || []), { id: `hol-${Date.now()}`, name: holidayName.trim(), date: holidayDate }],
    });
    setHolidayName('');
    setHolidayDate('');
    showToast('Holiday added.', 'success');
  };

  const handleDeleteHoliday = (id) => {
    updateWorkingCalendar({
      ...workingCalendar,
      holidays: (workingCalendar.holidays || []).filter(h => h.id !== id),
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760 }}>
      <div>
        <h1 className="page-title">Working Calendars</h1>
        <p className="page-header-subtitle">Configure default working hours per day, weekend days, and company holidays.</p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="input-group" style={{ maxWidth: 220 }}>
          <label className="input-label">Default Working Hours / Day</label>
          <input type="number" className="input-field" min={4} max={12} value={hoursPerDay} onChange={e => setHoursPerDay(e.target.value)} />
        </div>

        <div className="input-group">
          <label className="input-label">Weekend Days (click to toggle)</label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {allDays.map(day => (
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
          <button type="button" className="btn btn-primary" onClick={handleSaveCalendar}>Save Schedule</button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="section-heading">Company Holidays</h2>
        <form onSubmit={handleAddHoliday} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input className="input-field" style={{ flex: 1, minWidth: 180 }} placeholder="Holiday name" value={holidayName} onChange={e => setHolidayName(e.target.value)} required />
          <input type="date" className="input-field" style={{ width: 170 }} value={holidayDate} onChange={e => setHolidayDate(e.target.value)} required />
          <button type="submit" className="btn btn-secondary">+ Add Holiday</button>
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
              {(workingCalendar.holidays || []).map(h => (
                <tr key={h.id}>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{h.name}</td>
                  <td>{h.date}</td>
                  <td>
                    <button type="button" className="icon-btn" style={{ color: 'var(--danger)' }} onClick={() => handleDeleteHoliday(h.id)}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>delete</span>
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
