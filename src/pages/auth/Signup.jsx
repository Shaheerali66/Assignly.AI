import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLES, ROLE_LABELS, DEPARTMENTS } from '../../types/constants';
import { BrandLogo } from '../../components/ui/FlatUI';
import './Login.css';

const roleOrder = [ROLES.MANAGER, ROLES.EMPLOYEE, ROLES.ADMIN, ROLES.TEAM_LEAD];

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(ROLES.MANAGER);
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
    } catch {
      /* handled in context */
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-left">
        <div className="auth-left-inner">
          <Link to="/"><BrandLogo size={32} /></Link>
          <h2 className="auth-tagline">Right Task, Right Person, Right Time.</h2>
          <p className="auth-subcopy">
            Create a local demo account to test task creation, candidate matching, workload tracking, and team assignment flows.
          </p>
          <ul className="auth-bullets">
            <li className="auth-bullet">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>check_circle</span>
              <span>Separate views for Managers, Team Leads, Employees, and Admins.</span>
            </li>
            <li className="auth-bullet">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>check_circle</span>
              <span>Transparent score breakdowns with no black-box assignment.</span>
            </li>
            <li className="auth-bullet">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>check_circle</span>
              <span>All changes persist locally inside your browser session.</span>
            </li>
          </ul>
        </div>
      </aside>

      <main className="auth-right">
        <div className="auth-form-container">
          <div className="auth-mobile-brand">
            <Link to="/"><BrandLogo size={28} /></Link>
          </div>

          <div>
            <h1 className="page-title">Create Account</h1>
            <p className="page-header-subtitle">Set up your profile and select your workspace role.</p>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>error</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group">
              <label className="input-label">Role (FYP demo selector)</label>
              <div className="auth-role-tabs" role="tablist" aria-label="Role selector">
                {roleOrder.map(r => (
                  <button
                    key={r}
                    type="button"
                    role="tab"
                    aria-selected={role === r}
                    className={`auth-role-tab ${role === r ? 'active' : ''}`}
                    onClick={() => setRole(r)}
                  >
                    {r === ROLES.TEAM_LEAD ? 'Lead' : ROLE_LABELS[r]}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="reg-name">Full Name</label>
              <input id="reg-name" type="text" className="input-field" placeholder="Sara Ahmed" value={name} onChange={e => setName(e.target.value)} required />
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="reg-email">Email</label>
              <input id="reg-email" type="email" className="input-field" placeholder="sara@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="reg-password">Password</label>
              <input id="reg-password" type="password" className="input-field" placeholder="Minimum 6 characters" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
            </div>

            <div className="form-row-2">
              <div className="input-group">
                <label className="input-label" htmlFor="reg-dept">Department</label>
                <select id="reg-dept" className="select-field" value={department} onChange={e => setDepartment(e.target.value)}>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label" htmlFor="reg-title">Job Title</label>
                <input id="reg-title" type="text" className="input-field" placeholder="e.g. Frontend Dev" value={title} onChange={e => setTitle(e.target.value)} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 40 }} disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 500 }}>Sign in</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
