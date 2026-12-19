import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import './ManagerDashboard.css';

export default function EmployeesList() {
  const { employees } = useApp();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');

  const filtered = employees.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.title.toLowerCase().includes(search.toLowerCase());
    const matchesDept = deptFilter === 'all' || e.department === deptFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="manager-dashboard">
      <div className="dashboard-banner">
        <div>
          <h1 className="text-display-lg" style={{ fontSize: 28 }}>Employees & Skills</h1>
          <p className="text-body-md" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>
            Monitor capacity, skills, performance, and current task workload across all team members.
          </p>
        </div>
      </div>

      <div className="tasks-controls">
        <div className="search-bar">
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>search</span>
          <input type="text" placeholder="Search employees..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <select className="select-field pill-select" value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
          <option value="all">All Departments</option>
          <option value="Engineering">Engineering</option>
          <option value="Design">Design</option>
          <option value="QA">QA</option>
        </select>
      </div>

      <div className="grid-3">
        {filtered.map(emp => (
          <div key={emp.id} className="card">
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <img src={emp.avatar} alt={emp.name} className="user-avatar-lg" />
              <div>
                <div className="text-body-md" style={{ fontWeight: 600 }}>{emp.name}</div>
                <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>{emp.title}</div>
                <span className={`badge ${emp.workload > 80 ? 'badge-high' : 'badge-low'}`} style={{ marginTop: 4 }}>
                  Workload: {emp.workload}%
                </span>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div className="text-caption" style={{ color: 'var(--on-surface-variant)', marginBottom: 6 }}>Top Skills</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {emp.skills?.slice(0, 4).map((s, i) => (
                  <span key={i} className="badge badge-primary">{s.name} ({s.proficiency}%)</span>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyBetween: 'space-between', marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--outline-variant)' }}>
              <span className="text-caption">Performance: <strong>{emp.performance?.overall}%</strong></span>
              <span className="text-caption">Active Tasks: <strong>{emp.activeTasks}</strong></span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
