import { useState } from 'react';
import { useToast } from '../../context/ToastContext';

export default function SettingsPage() {
  const { showToast } = useToast();
  const [skillWeight, setSkillWeight] = useState(40);
  const [availWeight, setAvailWeight] = useState(20);
  const [workloadWeight, setWorkloadWeight] = useState(15);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [riskAlerts, setRiskAlerts] = useState(true);

  const handleSave = (e) => {
    e.preventDefault();
    showToast('System settings saved locally.', 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 680 }}>
      <div>
        <h1 className="page-title">System Settings</h1>
        <p className="page-header-subtitle">
          Configure matching weight defaults and workspace notification preferences.
        </p>
      </div>

      <form onSubmit={handleSave} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h2 className="section-heading">Matching Score Weights (Default FYP Heuristic)</h2>

        <div className="input-group">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label className="input-label">Skill Match Weight</label>
            <strong style={{ fontSize: 12 }}>{skillWeight}%</strong>
          </div>
          <input type="range" min={10} max={60} value={skillWeight} onChange={e => setSkillWeight(Number(e.target.value))} className="flat-slider" />
        </div>

        <div className="input-group">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label className="input-label">Availability Weight</label>
            <strong style={{ fontSize: 12 }}>{availWeight}%</strong>
          </div>
          <input type="range" min={10} max={40} value={availWeight} onChange={e => setAvailWeight(Number(e.target.value))} className="flat-slider" />
        </div>

        <div className="input-group">
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <label className="input-label">Workload Balance Weight</label>
            <strong style={{ fontSize: 12 }}>{workloadWeight}%</strong>
          </div>
          <input type="range" min={5} max={30} value={workloadWeight} onChange={e => setWorkloadWeight(Number(e.target.value))} className="flat-slider" />
        </div>

        <div style={{ borderTop: '1px solid var(--border-default)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 className="card-title">Notifications</h3>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={emailAlerts} onChange={e => setEmailAlerts(e.target.checked)} />
            Send assignment notification summaries
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
            <input type="checkbox" checked={riskAlerts} onChange={e => setRiskAlerts(e.target.checked)} />
            Highlight deadline-risk alerts on dashboard
          </label>
        </div>

        <div>
          <button type="submit" className="btn btn-primary">Save Settings</button>
        </div>
      </form>
    </div>
  );
}
