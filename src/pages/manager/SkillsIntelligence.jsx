import { useApp } from '../../context/AppContext';
import { ALL_SKILLS } from '../../types/constants';
import { ProgressBar } from '../../components/ui/FlatUI';
import './ManagerDashboard.css';

export default function SkillsIntelligence() {
  const { employees } = useApp();
  const activeEmployees = employees.filter(e => e.status !== 'deactivated');

  const skillStats = ALL_SKILLS.slice(0, 12).map(skillName => {
    const qualified = activeEmployees.filter(e =>
      (e.skills || []).some(s => s.name.toLowerCase() === skillName.toLowerCase())
    );
    const avgProficiency = qualified.length > 0
      ? Math.round(
          qualified.reduce((acc, e) => {
            const sk = e.skills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
            return acc + (sk?.proficiency || 0);
          }, 0) / qualified.length
        )
      : 0;
    return { name: skillName, count: qualified.length, avgProficiency };
  });

  const scarceSkills = skillStats.filter(s => s.count <= 1);

  return (
    <div className="manager-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Skills Intelligence &amp; Coverage</h1>
          <p className="page-header-subtitle">
            Team skill distribution, average proficiency, and single-point-of-failure bottlenecks.
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="section-heading" style={{ marginBottom: 14 }}>Skill Coverage Catalog</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {skillStats.map(s => (
              <div key={s.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.name}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {s.count} qualified · {s.avgProficiency}% avg
                  </span>
                </div>
                <ProgressBar
                  value={s.avgProficiency}
                  tone={s.count === 0 ? 'muted' : s.count === 1 ? 'warning' : 'primary'}
                  showLabel={false}
                  small
                />
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="section-heading">Scarce Skills &amp; Bottlenecks</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Skills with 0–1 qualified team members may cause assignment bottlenecks during peak sprints.
          </p>
          {scarceSkills.length === 0 ? (
            <div className="callout-info">All tracked skills currently have 2+ team members.</div>
          ) : (
            scarceSkills.map(s => (
              <div
                key={s.name}
                style={{
                  padding: 12,
                  border: '1px solid var(--border-default)',
                  borderLeft: `3px solid ${s.count === 0 ? 'var(--danger)' : 'var(--warning)'}`,
                  borderRadius: 6,
                  background: 'var(--bg-app)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>{s.name}</strong>
                  <span className={`badge ${s.count === 0 ? 'badge-danger' : 'badge-warning'}`}>
                    {s.count === 0 ? 'Gap (0)' : 'Single Owner (1)'}
                  </span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {s.count === 0
                    ? 'No team member lists this skill yet. Consider hiring or cross-training.'
                    : 'Only 1 team member holds this skill. Consider pairing for knowledge transfer.'}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
