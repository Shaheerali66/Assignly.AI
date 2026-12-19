import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LOGO_URL, ROLES, DEPARTMENTS } from '../../types/constants';
import './Login.css';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.EMPLOYEE);
  const [department, setDepartment] = useState('Engineering');
  const [title, setTitle] = useState('');
  const { signup, error, loading, clearError, getRoleRedirect } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    try {
      const user = await signup({ name, email, password, role, department, title });
      navigate(getRoleRedirect(user.role));
    } catch (err) { /* handled in context */ }
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand-card">
          <div className="login-brand-content">
            <img src={LOGO_URL} alt="Assignly AI" className="login-brand-logo" />
            <h2 className="text-headline-lg" style={{ color: '#fff', marginTop: 24 }}>Join Assignly AI</h2>
            <p className="text-body-lg" style={{ color: 'rgba(255,255,255,0.8)', marginTop: 8 }}>
              Experience intelligent workforce allocation and smart task assignment.
            </p>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-container">
          <div className="login-form-header">
            <h1 className="text-headline-lg">Create an Account</h1>
            <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
              Get started with Assignly AI workforce intelligence
            </p>
          </div>

          {error && (
            <div className="login-error animate-scale-in">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--error)' }}>error</span>
              <span className="text-body-sm" style={{ color: 'var(--error)' }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="input-group">
              <label className="input-label">Full Name</label>
              <input type="text" className="input-field" placeholder="Jane Doe" value={name} onChange={e => setName(e.target.value)} required />
            </div>

            <div className="input-group">
              <label className="input-label">Work Email</label>
              <input type="email" className="input-field" placeholder="jane@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>

            <div className="input-group">
              <label className="input-label">Password</label>
              <input type="password" className="input-field" placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="input-group">
                <label className="input-label">Role</label>
                <select className="select-field" value={role} onChange={e => setRole(e.target.value)}>
                  <option value={ROLES.MANAGER}>Manager</option>
                  <option value={ROLES.TEAM_LEAD}>Team Lead</option>
                  <option value={ROLES.EMPLOYEE}>Employee</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Department</label>
                <select className="select-field" value={department} onChange={e => setDepartment(e.target.value)}>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Job Title</label>
              <input type="text" className="input-field" placeholder="e.g. Senior Frontend Engineer" value={title} onChange={e => setTitle(e.target.value)} />
            </div>

            <button type="submit" className="btn btn-primary login-submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-body-sm" style={{ textAlign: 'center', color: 'var(--on-surface-variant)', marginTop: 24 }}>
            Already have an account? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
