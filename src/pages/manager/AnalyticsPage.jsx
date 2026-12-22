import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { ALL_SKILLS } from '../../types/constants';
import { WorkloadBar } from '../../components/ui/FlatUI';
import './ManagerDashboard.css';

const completionTrend = [
  { week: 'W1', onTime: 78 },
  { week: 'W2', onTime: 82 },
  { week: 'W3', onTime: 80 },
  { week: 'W4', onTime: 86 },
  { week: 'W5', onTime: 84 },
  { week: 'W6', onTime: 88 },
];

const evaluationModels = [
  { model: 'Keyword Baseline', precision: 'Pending', recall: 'Pending', f1: 'Pending', ndcg: 'Pending' },
  { model: 'TF-IDF + Cosine Similarity', precision: 'Pending', recall: 'Pending', f1: 'Pending', ndcg: 'Pending' },
  { model: 'Sentence Transformers', precision: 'Pending', recall: 'Pending', f1: 'Pending', ndcg: 'Pending' },
  { model: 'Hybrid Ranking (Target: 85%+)', precision: 'Pending', recall: 'Pending', f1: 'Pending', ndcg: 'Pending' },
];

const allocationTimeData = [
  { method: 'Manual (Illustrative)', minutes: 25 },
  { method: 'Assignly AI (Target)', minutes: 5 },
];

export default function AnalyticsPage() {
  const { tasks, employees } = useApp();
  const [tab, setTab] = useState('overview');

  const activeEmployees = employees.filter(e => e.status !== 'deactivated');

  const workloadData = activeEmployees.map(e => ({
    name: e.name.split(' ')[0],
    workload: e.workload || 0,
  }));

  const statusBreakdown = [
    { status: 'To Do', count: tasks.filter(t => t.status === 'To Do' || t.status === 'Assigned').length },
    { status: 'In Progress', count: tasks.filter(t => t.status === 'In Progress').length },
    { status: 'Review', count: tasks.filter(t => t.status === 'Under Review').length },
    { status: 'Blocked', count: tasks.filter(t => t.status === 'Blocked').length },
    { status: 'Completed', count: tasks.filter(t => t.status === 'Completed').length },
  ];

  const scarceSkills = ALL_SKILLS.slice(0, 14).map(skill => {
    const count = activeEmployees.filter(e =>
      (e.skills || []).some(s => s.name.toLowerCase() === skill.toLowerCase())
    ).length;
    return { skill, count };
  }).filter(s => s.count <= 1);

  const overloaded = activeEmployees.filter(e => e.workload >= 70);

  return (
    <div className="manager-dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics &amp; FYP Evaluation</h1>
          <p className="page-header-subtitle">
            Workforce distribution, skill gaps, fairness checks, and AI ranking model benchmark template.
          </p>
        </div>
      </div>

      <div className="flat-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'overview'} className={`flat-tab ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
          Workforce Overview
        </button>
        <button type="button" role="tab" aria-selected={tab === 'fairness'} className={`flat-tab ${tab === 'fairness' ? 'active' : ''}`} onClick={() => setTab('fairness')}>
          Skill Gaps &amp; Fairness
        </button>
        <button type="button" role="tab" aria-selected={tab === 'evaluation'} className={`flat-tab ${tab === 'evaluation' ? 'active' : ''}`} onClick={() => setTab('evaluation')}>
          AI Model Evaluation
        </button>
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="grid-2">
            <div className="card">
              <h2 className="section-heading" style={{ marginBottom: 4 }}>Workload Distribution</h2>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
                Green &lt;50% · Amber 50–75% · Red &gt;80%
              </p>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={workloadData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 12 }} />
                    <Bar dataKey="workload" radius={[4, 4, 0, 0]}>
                      {workloadData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.workload > 80 ? '#DC2626' : entry.workload >= 50 ? '#D97706' : '#16A34A'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h2 className="section-heading" style={{ marginBottom: 4 }}>On-Time Completion Trend</h2>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
                Illustrative sample weekly trend (%)
              </p>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <LineChart data={completionTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <YAxis domain={[60, 100]} tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 12 }} />
                    <Line type="monotone" dataKey="onTime" stroke="#2563EB" strokeWidth={2} dot={{ r: 4, fill: '#2563EB' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="section-heading" style={{ marginBottom: 14 }}>Task Status Breakdown</h2>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={statusBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="status" tick={{ fontSize: 12, fill: '#4B5563' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4B5563' }} />
                  <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 12 }} />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'fairness' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="section-heading">Missing / Scarce Skills</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Skills held by 0 or 1 employee across the active roster:
            </p>
            {scarceSkills.map(s => (
              <div
                key={s.skill}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  border: '1px solid var(--border-default)',
                  borderRadius: 6,
                  background: 'var(--bg-app)',
                }}
              >
                <span style={{ fontWeight: 500 }}>{s.skill}</span>
                <span className={`badge ${s.count === 0 ? 'badge-danger' : 'badge-warning'}`}>
                  {s.count === 0 ? 'Missing (0)' : 'Scarce (1)'}
                </span>
              </div>
            ))}
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="section-heading">Workload Fairness Alerts</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Flags employees at or above 70% utilization who may be receiving tasks repeatedly.
            </p>
            {overloaded.length === 0 ? (
              <div className="callout-info">No fairness imbalance detected across active employees.</div>
            ) : (
              overloaded.map(emp => (
                <div
                  key={emp.id}
                  style={{
                    padding: 12,
                    border: '1px solid var(--border-default)',
                    borderLeft: `3px solid ${emp.workload > 80 ? 'var(--danger)' : 'var(--warning)'}`,
                    borderRadius: 6,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{emp.name}</strong>
                    <span className={`badge ${emp.workload > 80 ? 'badge-danger' : 'badge-warning'}`}>
                      {emp.activeTasks} active tasks
                    </span>
                  </div>
                  <WorkloadBar value={emp.workload} small />
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'evaluation' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="callout-info" style={{ fontSize: 13 }}>
            <strong>Honest Evaluation Note:</strong> Display actual measured results after running experiments on the labelled dataset. Values below are marked <em>Pending</em> until benchmark runs are completed.
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Model / Method</th>
                  <th>Precision@K</th>
                  <th>Recall@K</th>
                  <th>F1-Score</th>
                  <th>NDCG</th>
                </tr>
              </thead>
              <tbody>
                {evaluationModels.map(row => (
                  <tr key={row.model}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.model}</td>
                    <td><span className="badge badge-neutral">{row.precision}</span></td>
                    <td><span className="badge badge-neutral">{row.recall}</span></td>
                    <td><span className="badge badge-neutral">{row.f1}</span></td>
                    <td><span className="badge badge-neutral">{row.ndcg}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <h2 className="section-heading" style={{ marginBottom: 4 }}>Manual vs. AI Allocation Time (Illustrative Target)</h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
              Average minutes per task assignment — to be validated in user study experiments.
            </p>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={allocationTimeData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis type="number" tick={{ fontSize: 12, fill: '#4B5563' }} unit="m" />
                  <YAxis type="category" dataKey="method" width={160} tick={{ fontSize: 12, fill: '#4B5563' }} />
                  <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 6, fontSize: 12 }} />
                  <Bar dataKey="minutes" radius={[0, 4, 4, 0]}>
                    <Cell fill="#6B7280" />
                    <Cell fill="#2563EB" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
