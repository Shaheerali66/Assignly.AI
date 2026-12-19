import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LOGO_URL, DEMO_ACCOUNTS } from '../../types/constants';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, error, loading, clearError, getRoleRedirect } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    try {
      const user = await login(email, password);
      navigate(getRoleRedirect(user.role));
    } catch (err) { /* error is set in context */ }
  };

  const handleDemoLogin = async (account) => {
    clearError();
    setEmail(account.email);
    setPassword(account.password);
    try {
      const user = await login(account.email, account.password);
      navigate(getRoleRedirect(user.role));
    } catch (err) { /* error is set in context */ }
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-brand-card">
          <div className="login-brand-bg" />
          <div className="login-brand-content">
            <img src={LOGO_URL} alt="Assignly AI" className="login-brand-logo" />
            <h2 className="text-headline-lg" style={{ color: '#fff', marginTop: 24 }}>Workforce Intelligence</h2>
            <p className="text-body-lg" style={{ color: 'rgba(255,255,255,0.8)', marginTop: 8, maxWidth: 380 }}>
              AI-powered task assignment and team management for the modern enterprise.
            </p>
            <div className="login-brand-features">
              {['Smart AI matching', 'Workload intelligence', 'Risk detection', 'Team analytics'].map((f, i) => (
                <div key={i} className="login-brand-feature">
                  <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'rgba(255,255,255,0.9)' }}>check_circle</span>
                  <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14 }}>{f}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-container">
          <div className="login-form-header">
            <h1 className="text-headline-lg">Welcome back</h1>
            <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
              Sign in to your Assignly AI account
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
              <label className="input-label">Email</label>
              <div className="login-input-wrap">
                <span className="material-symbols-outlined login-input-icon">mail</span>
                <input type="email" className="input-field login-input" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
            </div>
            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <label className="input-label">Password</label>
                <Link to="/forgot-password" className="text-body-sm" style={{ color: 'var(--primary)' }}>Forgot password?</Link>
              </div>
              <div className="login-input-wrap">
                <span className="material-symbols-outlined login-input-icon">lock</span>
                <input type={showPassword ? 'text' : 'password'} className="input-field login-input" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required />
                <button type="button" className="login-input-toggle" onClick={() => setShowPassword(!showPassword)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>{showPassword ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-primary login-submit" disabled={loading}>
              {loading ? (
                <><span className="material-symbols-outlined animate-spin-slow" style={{ fontSize: 18 }}>progress_activity</span> Signing in...</>
              ) : 'Sign In'}
            </button>
          </form>

          <div className="login-divider"><span>Demo Accounts</span></div>

          <div className="demo-accounts">
            {DEMO_ACCOUNTS.map(account => (
              <button key={account.email} className="demo-account-btn" onClick={() => handleDemoLogin(account)} disabled={loading}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>
                  {account.role === 'manager' ? 'manage_accounts' : account.role === 'teamLead' ? 'groups' : 'person'}
                </span>
                <div className="demo-account-info">
                  <span className="text-body-sm" style={{ fontWeight: 600 }}>
                    {account.role === 'manager' ? 'Manager' : account.role === 'teamLead' ? 'Team Lead' : 'Employee'}
                  </span>
                  <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{account.email}</span>
                </div>
                <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--outline)', marginLeft: 'auto' }}>arrow_forward</span>
              </button>
            ))}
          </div>

          <p className="text-body-sm" style={{ textAlign: 'center', color: 'var(--on-surface-variant)', marginTop: 24 }}>
            Don't have an account? <Link to="/signup" style={{ color: 'var(--primary)', fontWeight: 600 }}>Sign Up</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
