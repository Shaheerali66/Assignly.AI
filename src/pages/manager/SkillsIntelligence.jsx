import { useApp } from '../../context/AppContext';
import { ALL_SKILLS } from '../../types/constants';
import './ManagerDashboard.css';

export default function SkillsIntelligence() {
  const { employees } = useApp();

  // Aggregate skills distribution
  const skillStats = ALL_SKILLS.slice(0, 10).map(skillName => {
    const qualifiedEmployees = employees.filter(e => e.skills?.some(s => s.name.toLowerCase() === skillName.toLowerCase()));
    const avgProficiency = qualifiedEmployees.length > 0
      ? Math.round(qualifiedEmployees.reduce((acc, e) => {
          const s = e.skills.find(sk => sk.name.toLowerCase() === skillName.toLowerCase());
          return acc + (s?.proficiency || 0);
        }, 0) / qualifiedEmployees.length)
      : 0;

    return {
      name: skillName,
      count: qualifiedEmployees.length,
      avgProficiency,
    };
  });

  return (
    <div className="manager-dashboard">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28 }}>Skills Intelligence & Coverage</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Organization-wide skill vector catalog, proficiency scores, and skill gap analysis.
          </p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="text-headline-md" style={{ fontSize: 18, marginBottom: 16 }}>Skill Coverage Catalog</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {skillStats.map(s => (
              <div key={s.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="text-body-sm" style={{ fontWeight: 600 }}>{s.name}</span>
                  <span className="text-caption">{s.count} Qualified • {s.avgProficiency}% Avg Proficiency</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill ai" style={{ width: `${s.avgProficiency}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-ai">
          <h2 className="text-headline-md" style={{ fontSize: 18, marginBottom: 12 }}>
            <span className="material-symbols-outlined filled" style={{ color: 'var(--tertiary)', marginRight: 8 }}>psychology</span>
            AI Skill Gap Insights
          </h2>
          <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>
            Based on upcoming Q4 roadmap tasks, your organization has key skill bottlenecks:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
            <div className="card" style={{ padding: 12, background: 'var(--surface-container-lowest)' }}>
              <div className="text-body-sm" style={{ fontWeight: 600, color: 'var(--error)' }}>D3.js / Data Visualization</div>
              <div className="text-caption" style={{ color: 'var(--on-surface-variant)', marginTop: 2 }}>
                Only 1 engineer (Ahmed Khan) has high proficiency (88%). High risk of bottleneck for analytics tasks.
              </div>
            </div>

            <div className="card" style={{ padding: 12, background: 'var(--surface-container-lowest)' }}>
              <div className="text-body-sm" style={{ fontWeight: 600, color: 'var(--warning)' }}>Kubernetes / Cloud Infra</div>
              <div className="text-caption" style={{ color: 'var(--on-surface-variant)', marginTop: 2 }}>
                Only Bilal Siddiqui currently handles Cloud tasks. Recommended cross-training for Backend team.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
