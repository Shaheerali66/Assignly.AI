import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DEMO_ACCOUNTS, ROLES, ROLE_LABELS } from '../../types/constants';
import { BrandLogo } from '../../components/ui/FlatUI';
import './Login.css';

const roleOrder = [ROLES.MANAGER, ROLES.EMPLOYEE, ROLES.ADMIN, ROLES.TEAM_LEAD];

export default function Login() {
  const [selectedRole, setSelectedRole] = useState(ROLES.MANAGER);
  const [email, setEmail] = useState('manager@assignly.ai');
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const { login, error, loading, clearError, getRoleRedirect } = useAuth();
  const navigate = useNavigate();

  const handleRoleSelect = (role) => {
    setSelectedRole(role);
    const match = DEMO_ACCOUNTS.find(a => a.role === role);
    if (match) {
      setEmail(match.email);
      setPassword(match.password);
    }
    clearError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    try {
      const user = await login(email, password);
      navigate(getRoleRedirect(user.role));
    } catch {
      /* error shown from context */
    }
  };

  const handleDemoLogin = async (account) => {
    clearError();
    setSelectedRole(account.role);
    setEmail(account.email);
    setPassword(account.password);
    try {
      const user = await login(account.email, account.password);
      navigate(getRoleRedirect(user.role));
    } catch {
      /* error shown from context */
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-left">
        <div className="auth-left-inner">
          <Link to="/"><BrandLogo size={32} /></Link>
          <h2 className="auth-tagline">Right Task, Right Person, Right Time.</h2>
          <p className="auth-subcopy">
            Intelligent task allocation and workforce management with explainable recommendations and manager-approved decisions.
          </p>
          <ul className="auth-bullets">
            <li className="auth-bullet">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>check_circle</span>
              <span>Extracts required skills and effort range from task descriptions.</span>
            </li>
            <li className="auth-bullet">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>check_circle</span>
              <span>Matches candidates using skills, availability, and current workload.</span>
            </li>
            <li className="auth-bullet">
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>check_circle</span>
              <span>Flags deadline risks and suggests backup candidates for review.</span>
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
            <h1 className="page-title">Sign in to Assignly</h1>
            <p className="page-header-subtitle">Choose a demo role or enter your account credentials.</p>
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
                    aria-selected={selectedRole === r}
                    className={`auth-role-tab ${selectedRole === r ? 'active' : ''}`}
                    onClick={() => handleRoleSelect(r)}
                  >
                    {r === ROLES.TEAM_LEAD ? 'Lead' : ROLE_LABELS[r]}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                className="input-field"
                placeholder="you@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="input-label" htmlFor="login-password">Password</label>
                <button
                  type="button"
                  style={{ fontSize: 12, color: 'var(--primary)' }}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="Enter password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', height: 40 }} disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider"><span>Quick Demo Login (password: demo123)</span></div>

          <div className="auth-demo-grid">
            {DEMO_ACCOUNTS.map(account => (
              <button
                key={account.email}
                type="button"
                className="auth-demo-btn"
                onClick={() => handleDemoLogin(account)}
                disabled={loading}
              >
                <span className="auth-demo-role">{ROLE_LABELS[account.role]}</span>
                <span className="auth-demo-email">{account.email}</span>
              </button>
            ))}
          </div>

          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-secondary)' }}>
            Don&apos;t have an account?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 500 }}>Create account</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
