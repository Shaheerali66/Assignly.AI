import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ALL_SKILLS, DEPARTMENTS, USER_EMPLOYEE_MAP, AVATAR_URLS } from '../../types/constants';
import './MyTeam.css';

export default function MyTeam() {
  const { user } = useAuth();
  const { employees, teams, tasks, addTeamMember, removeTeamMember } = useApp();

  const isTeamLead = user?.role === 'teamLead';
  const currentEmpId = USER_EMPLOYEE_MAP[user?.id] || 'e5'; // Zara Malik
  const currentTeam = teams.find(t => t.lead === currentEmpId) || teams[0];

  // Active team members
  const activeMembers = employees.filter(e => 
    (currentTeam?.members?.includes(e.id) || e.id === currentTeam?.lead) && e.status !== 'deactivated'
  );

  // Inactive / Archived former team members
  const inactiveMembers = employees.filter(e => 
    e.status === 'deactivated' || e.status === 'inactive'
  );

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(null); // employeeId
  const [successBanner, setSuccessBanner] = useState(null);

  // Add Member Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'Frontend Engineer',
    department: currentTeam?.department || 'Engineering',
    skills: ['React', 'JavaScript'],
    proficiency: 85,
    experience: 3,
    performance: 90,
    availability: 80,
    workload: 30,
    username: '',
    tempPassword: 'demo123Password',
    assignedRoleInTeam: 'Frontend Specialist',
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const newMember = addTeamMember({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      title: formData.role,
      department: formData.department,
      skills: formData.skills.map(s => ({ name: s, proficiency: formData.proficiency })),
      experience: parseInt(formData.experience),
      performance: parseInt(formData.performance),
      availability: parseInt(formData.availability),
      workload: parseInt(formData.workload),
      username: formData.username || formData.email.split('@')[0],
      tempPassword: formData.tempPassword,
      teamId: currentTeam?.id || 't1',
      avatar: AVATAR_URLS.ahmed,
    });

    setShowAddModal(false);
    setSuccessBanner(`Team member ${newMember.name} added successfully and invitation email has been sent to ${newMember.email}.`);
    setTimeout(() => setSuccessBanner(null), 5000);
  };

  const handleRemoveConfirm = () => {
    if (showRemoveModal) {
      removeTeamMember(showRemoveModal);
      setShowRemoveModal(null);
      setSuccessBanner('Team member removed and account access deactivated. Historical data preserved.');
      setTimeout(() => setSuccessBanner(null), 4000);
    }
  };

  return (
    <div className="my-team-page">
      {/* Header Banner */}
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28, lineHeight: '36px' }}>
            My Team — {currentTeam?.name || 'Frontend Team'}
          </h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Manage team members, roles, capacity, and workforce availability.
          </p>
        </div>

        {/* Add Member button (Team Lead ONLY) */}
        {isTeamLead && (
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>person_add</span>
            + Add Team Member
          </button>
        )}
      </div>

      {successBanner && (
        <div className="success-banner animate-fade-in" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16, background: 'rgba(16,185,129,0.1)', borderLeft: '4px solid var(--success)', borderRadius: 'var(--radius-default)' }}>
          <span className="material-symbols-outlined" style={{ color: 'var(--success)' }}>check_circle</span>
          <span className="text-body-sm" style={{ fontWeight: 600 }}>{successBanner}</span>
        </div>
      )}

      {/* Active Team Members Grid */}
      <div className="team-section">
        <h2 className="text-headline-md" style={{ fontSize: 20, marginBottom: 16 }}>
          Active Team Members ({activeMembers.length})
        </h2>

        <div className="grid-3">
          {activeMembers.map(emp => {
            const empTasks = tasks.filter(t => t.assignedTo === emp.id);
            const isLead = emp.id === currentTeam?.lead;

            return (
              <div key={emp.id} className="member-card card animate-fade-in">
                {isLead && <span className="badge badge-ai-lead team-lead-tag">Team Lead</span>}

                <div className="member-card-header">
                  <img src={emp.avatar} alt="" className="user-avatar-lg" />
                  <div>
                    <div className="text-body-md" style={{ fontWeight: 700 }}>{emp.name}</div>
                    <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{emp.title}</div>
                    <span className={`badge ${emp.workload > 80 ? 'badge-high' : emp.workload > 50 ? 'badge-medium' : 'badge-low'}`} style={{ marginTop: 6, fontSize: 10 }}>
                      Workload: {emp.workload}%
                    </span>
                  </div>
                </div>

                {/* Skills */}
                <div style={{ marginTop: 16 }}>
                  <div className="text-caption" style={{ color: 'var(--on-surface-variant)', marginBottom: 6 }}>Skills</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {emp.skills?.slice(0, 4).map((s, i) => (
                      <span key={i} className="badge badge-primary">{s.name} ({s.proficiency}%)</span>
                    ))}
                  </div>
                </div>

                {/* Footer Stats */}
                <div className="member-card-footer" style={{ marginTop: 16 }}>
                  <div className="text-caption">Rating: <strong>{emp.performance?.rating || 4.5}</strong></div>
                  <div className="text-caption">Active Tasks: <strong>{empTasks.length}</strong></div>
                </div>

                {/* Action controls (Team Lead ONLY, excluding self) */}
                {isTeamLead && !isLead && (
                  <div className="member-card-actions" style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(195,198,214,0.2)' }}>
                    <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)', width: '100%' }} onClick={() => setShowRemoveModal(emp.id)}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>person_remove</span>
                      Remove From Team
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Inactive / Archived Members Section */}
      {inactiveMembers.length > 0 && (
        <div className="team-section" style={{ marginTop: 32 }}>
          <h2 className="text-headline-md" style={{ fontSize: 18, color: 'var(--on-surface-variant)', marginBottom: 16 }}>
            Inactive / Archived Members ({inactiveMembers.length})
          </h2>

          <div className="grid-3">
            {inactiveMembers.map(emp => (
              <div key={emp.id} className="member-card card" style={{ opacity: 0.75, background: 'var(--surface-container-low)' }}>
                <span className="badge badge-high" style={{ position: 'absolute', top: 12, right: 12, fontSize: 10 }}>
                  Deactivated
                </span>
                <div className="member-card-header">
                  <img src={emp.avatar} alt="" className="user-avatar-lg" style={{ filter: 'grayscale(1)' }} />
                  <div>
                    <div className="text-body-md" style={{ fontWeight: 600 }}>{emp.name}</div>
                    <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Former {emp.title}</div>
                    <div className="text-caption" style={{ color: 'var(--error)', marginTop: 4 }}>Access Disabled</div>
                  </div>
                </div>
                <div className="member-card-footer" style={{ marginTop: 16 }}>
                  <div className="text-caption">Last Team: <strong>{currentTeam?.name}</strong></div>
                  <div className="text-caption">Completed: <strong>{emp.completedTasks || 0} tasks</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── ADD TEAM MEMBER MODAL ─── */}
      {showAddModal && (
        <div className="overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal card animate-scale-in" onClick={e => e.stopPropagation()} style={{ maxWidth: 600, width: '90%' }}>
            <div className="modal-header">
              <h2 className="text-headline-md">+ Add Team Member</h2>
              <button className="icon-btn" onClick={() => setShowAddModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
              {/* Personal Info */}
              <div className="form-section-label">Personal Information</div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Full Name</label>
                  <input type="text" className="input-field" placeholder="e.g. Hassan Raza" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Email Address</label>
                  <input type="email" className="input-field" placeholder="e.g. hassan@assignly.ai" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required />
                </div>
              </div>

              {/* Professional Info */}
              <div className="form-section-label">Professional Information</div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Role</label>
                  <input type="text" className="input-field" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} required />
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
                  <label className="input-label">Skill Proficiency (%)</label>
                  <input type="number" className="input-field" value={formData.proficiency} onChange={e => setFormData({ ...formData, proficiency: e.target.value })} min={1} max={100} required />
                </div>
                <div className="input-group">
                  <label className="input-label">Experience (Years)</label>
                  <input type="number" className="input-field" value={formData.experience} onChange={e => setFormData({ ...formData, experience: e.target.value })} min={0} required />
                </div>
              </div>

              {/* Account Credentials */}
              <div className="form-section-label">Account Credentials (for Login)</div>
              <div className="form-row-2">
                <div className="input-group">
                  <label className="input-label">Username</label>
                  <input type="text" className="input-field" placeholder="e.g. hassan.raza" value={formData.username} onChange={e => setFormData({ ...formData, username: e.target.value })} />
                </div>
                <div className="input-group">
                  <label className="input-label">Temporary Password</label>
                  <input type="text" className="input-field" value={formData.tempPassword} onChange={e => setFormData({ ...formData, tempPassword: e.target.value })} required />
                </div>
              </div>

              <div className="modal-actions" style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>person_add</span>
                  Create Member & Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── REMOVE MEMBER CONFIRMATION MODAL ─── */}
      {showRemoveModal && (
        <div className="overlay" onClick={() => setShowRemoveModal(null)}>
          <div className="modal card animate-scale-in" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <h2 className="text-headline-md" style={{ color: 'var(--error)' }}>Remove Member From Team?</h2>
              <button className="icon-btn" onClick={() => setShowRemoveModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 12 }}>
              Removing <strong>{employees.find(e => e.id === showRemoveModal)?.name}</strong> will:
            </p>

            <ul style={{ paddingLeft: 20, marginTop: 8, fontSize: 13, color: 'var(--on-surface-variant)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>Remove employee from the active team.</li>
              <li>Disable active system access (cannot log in or send chat messages).</li>
              <li><strong>Preserve historical tasks, time tracking, performance data, and chat history.</strong></li>
            </ul>

            <div className="modal-actions" style={{ marginTop: 24 }}>
              <button className="btn btn-secondary" onClick={() => setShowRemoveModal(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ background: 'var(--error)', borderColor: 'var(--error)' }} onClick={handleRemoveConfirm}>
                Remove & Deactivate Member
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
