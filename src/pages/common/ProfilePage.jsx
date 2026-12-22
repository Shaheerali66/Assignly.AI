import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { ALL_SKILLS, ROLES, ROLE_LABELS, USER_EMPLOYEE_MAP } from '../../types/constants';
import { Avatar } from '../../components/ui/FlatUI';

export default function ProfilePage() {
  const { user } = useAuth();
  const { getEmployeeById, updateEmployeeProfile } = useApp();
  const { showToast } = useToast();

  const employeeId = USER_EMPLOYEE_MAP[user?.id];
  const employee = employeeId ? getEmployeeById(employeeId) : null;
  const isEmployee = user?.role === ROLES.EMPLOYEE;

  const [skills, setSkills] = useState((employee?.skills || []).map(s => s.name));
  const [newSkill, setNewSkill] = useState('');
  const [experienceSummary, setExperienceSummary] = useState(
    employee?.experienceSummary || `${employee?.experience || 3} years building production web applications.`
  );
  const [workingHours, setWorkingHours] = useState(employee?.capacity || 40);
  const [leaveStatus, setLeaveStatus] = useState(employee?.leaveStatus || 'Active');
  const [leaveDates, setLeaveDates] = useState(employee?.leaveDates || '');

  const handleAddSkill = (skill) => {
    if (skill && !skills.includes(skill)) setSkills([...skills, skill]);
    setNewSkill('');
  };

  const handleRemoveSkill = (skill) => {
    setSkills(skills.filter(s => s !== skill));
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (employee) {
      updateEmployeeProfile(employee.id, {
        skills: skills.map(name => {
          const existing = employee.skills?.find(s => s.name === name);
          return existing || { name, proficiency: 75 };
        }),
        experienceSummary,
        capacity: Number(workingHours) || 40,
        leaveStatus,
        leaveDates,
      });
    }
    showToast('Profile and availability saved.', 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760 }}>
      <div>
        <h1 className="page-title">{isEmployee ? 'My Profile & Skills' : 'User Profile'}</h1>
        <p className="page-header-subtitle">
          {isEmployee
            ? 'Keep your skills, working hours, and leave dates updated for accurate task matching.'
            : 'Account information and role details.'}
        </p>
      </div>

      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Avatar src={user?.avatar} name={user?.name} size="xl" />
        <div>
          <h2 className="section-heading">{user?.name}</h2>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{user?.title} · {user?.department || 'Engineering'}</div>
          <span className="badge badge-primary" style={{ marginTop: 6 }}>{ROLE_LABELS[user?.role] || user?.role}</span>
        </div>
      </div>

      <form onSubmit={handleSave} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="form-row-2">
          <div className="input-group">
            <label className="input-label">Full Name</label>
            <input type="text" className="input-field" defaultValue={user?.name} readOnly />
          </div>
          <div className="input-group">
            <label className="input-label">Email Address</label>
            <input type="email" className="input-field" defaultValue={user?.email} readOnly />
          </div>
        </div>

        {(isEmployee || employee) && (
          <>
            <div className="input-group">
              <label className="input-label">Skills</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {skills.map(s => (
                  <span key={s} className="skill-chip skill-chip-primary">
                    {s}
                    <button type="button" className="skill-chip-remove" onClick={() => handleRemoveSkill(s)}>×</button>
                  </span>
                ))}
              </div>
              <select
                className="select-field"
                style={{ marginTop: 6, maxWidth: 260 }}
                value={newSkill}
                onChange={e => handleAddSkill(e.target.value)}
              >
                <option value="">+ Add Skill...</option>
                {ALL_SKILLS.filter(s => !skills.includes(s)).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">Experience Summary</label>
              <textarea
                className="textarea-field"
                value={experienceSummary}
                onChange={e => setExperienceSummary(e.target.value)}
              />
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
                  onChange={e => setWorkingHours(e.target.value)}
                />
              </div>
              <div className="input-group">
                <label className="input-label">Availability Status</label>
                <select className="select-field" value={leaveStatus} onChange={e => setLeaveStatus(e.target.value)}>
                  <option value="Active">Active / Available</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Limited">Limited Availability</option>
                </select>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Upcoming Leave / Unavailability Dates</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Jan 20 – Jan 23, 2026"
                value={leaveDates}
                onChange={e => setLeaveDates(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary">Save Profile</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
