import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEPARTMENTS, USER_EMPLOYEE_MAP, AVATAR_URLS } from '../../types/constants';
import { Avatar, WorkloadBar } from '../../components/ui/FlatUI';
import './MyTeam.css';

export default function MyTeam() {
  const { user } = useAuth();
  const { employees, teams, tasks, addTeamMember, removeTeamMember } = useApp();
  const { showToast } = useToast();

  const isTeamLead = user?.role === 'teamLead';
  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5';
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];

  const activeMembers = employees.filter(
    e => (currentTeam?.members?.includes(e.id) || e.id === currentTeam?.lead) && e.status !== 'deactivated'
  );
  const inactiveMembers = employees.filter(e => e.status === 'deactivated' || e.status === 'inactive');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'Frontend Engineer',
    department: currentTeam?.department || 'Engineering',
    skills: ['React', 'JavaScript'],
    proficiency: 85,
    experience: 3,
    performance: 88,
    availability: 80,
    workload: 30,
    username: '',
    tempPassword: 'demo123Password',
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const newMember = addTeamMember({
      ...formData,
      title: formData.role,
      skills: formData.skills.map(s => ({ name: s, proficiency: Number(formData.proficiency) })),
      experience: Number(formData.experience),
      performance: Number(formData.performance),
      availability: Number(formData.availability),
      workload: Number(formData.workload),
      username: formData.username || formData.email.split('@')[0],
      teamId: currentTeam?.id || 't1',
      avatar: AVATAR_URLS.ahmed,
    });
    setShowAddModal(false);
    showToast(`Added ${newMember.name} and queued invitation notification.`, 'success');
  };

  const handleRemoveConfirm = () => {
    if (!showRemoveModal) return;
    removeTeamMember(showRemoveModal);
    setShowRemoveModal(null);
    showToast('Team member removed and account deactivated.', 'info');
  };

  return (
    <div className="my-team-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Team — {currentTeam?.name || 'Frontend Team'}</h1>
          <p className="page-header-subtitle">Manage team members, roles, capacity, and availability.</p>
        </div>
        {isTeamLead && (
          <button type="button" className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            + Add Team Member
          </button>
        )}
      </div>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 className="section-heading">Active Team Members ({activeMembers.length})</h2>
        <div className="grid-3">
          {activeMembers.map(emp => {
            const empTasks = tasks.filter(t => t.assignedTo === emp.id);
            const isLead = emp.id === currentTeam?.lead;
            return (
              <div key={emp.id} className="card member-card">
                <div className="member-card-header">
                  <Avatar src={emp.avatar} name={emp.name} size="lg" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15, color: 'var(--text-primary)' }}>{emp.name}</strong>
                      {isLead && <span className="badge badge-primary">Lead</span>}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{emp.title}</div>
                  </div>
                </div>

                <WorkloadBar value={emp.workload} small />

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {(emp.skills || []).slice(0, 4).map(s => (
                    <span key={s.name} className="skill-chip">{s.name} ({s.proficiency}%)</span>
                  ))}
                </div>

                <div className="member-card-footer">
                  <span>Rating: <strong>{emp.performance?.rating || 4.5}</strong></span>
                  <span>Active Tasks: <strong>{empTasks.length}</strong></span>
                </div>

                {isTeamLead && !isLead && (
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

      {inactiveMembers.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
          <h2 className="section-heading" style={{ color: 'var(--text-secondary)' }}>
            Inactive / Archived Members ({inactiveMembers.length})
          </h2>
          <div className="grid-3">
            {inactiveMembers.map(emp => (
              <div key={emp.id} className="card member-card" style={{ background: 'var(--bg-muted)' }}>
                <div className="member-card-header">
                  <Avatar src={emp.avatar} name={emp.name} size="lg" />
                  <div>
                    <strong style={{ fontSize: 14 }}>{emp.name}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Former {emp.title}</div>
                    <span className="badge badge-danger" style={{ marginTop: 4 }}>Deactivated</span>
                  </div>
                </div>
                <div className="member-card-footer">
                  <span>Completed: <strong>{emp.completedTasks || 0} tasks</strong></span>
                  <span>Access disabled</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {showAddModal && (
        <div className="overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="section-heading">Add Team Member</h2>
              <button type="button" className="icon-btn" onClick={() => setShowAddModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-section-label">Personal Information</div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Full Name</label>
                  <input className="input-field" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Email</label>
                  <input type="email" className="input-field" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required />
                </div>
              </div>
              <div className="form-section-label">Professional Information</div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Role</label>
                  <input className="input-field" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Department</label>
                  <select className="select-field" value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })}>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Proficiency (%)</label>
                  <input type="number" min={1} max={100} className="input-field" value={formData.proficiency} onChange={e => setFormData({ ...formData, proficiency: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Experience (years)</label>
                  <input type="number" min={0} className="input-field" value={formData.experience} onChange={e => setFormData({ ...formData, experience: e.target.value })} required />
                </div>
              </div>
              <div className="form-section-label">Account Credentials</div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Username</label>
                  <input className="input-field" value={formData.username} onChange={e => setFormData({ ...formData, username: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Temp Password</label>
                  <input className="input-field" value={formData.tempPassword} onChange={e => setFormData({ ...formData, tempPassword: e.target.value })} required />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRemoveModal && (
        <div className="overlay" onClick={() => setShowRemoveModal(null)}>
          <div className="modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2 className="section-heading" style={{ color: 'var(--danger)' }}>Remove Member From Team?</h2>
              <button type="button" className="icon-btn" onClick={() => setShowRemoveModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              Removing <strong>{employees.find(e => e.id === showRemoveModal)?.name}</strong> will deactivate login and chat access while preserving historical tasks and metrics.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setShowRemoveModal(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleRemoveConfirm}>Remove &amp; Deactivate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
