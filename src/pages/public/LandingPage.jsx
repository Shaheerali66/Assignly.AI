import { Link } from 'react-router-dom';
import { BrandLogo, WorkloadBar } from '../../components/ui/FlatUI';
import './LandingPage.css';

const previewMatches = [
  { name: 'Sara', role: 'UI/UX Design', load: 20, status: 'Recommended' },
  { name: 'Ahmed', role: 'Frontend Development', load: 30, status: 'Recommended' },
  { name: 'Ali', role: 'Backend API', load: 40, status: 'Recommended' },
  { name: 'Usman', role: 'QA & Testing', load: 85, status: 'High Load', high: true },
];

const manualProblems = [
  'Time-consuming manual assignment decisions across spreadsheets and chats',
  'Overloaded employees receiving urgent tasks while others have capacity',
  'Skill mismatches leading to slower delivery and rework',
  'Late deliveries caused by undetected progress gaps and tight deadlines',
  'No clear, auditable reason behind who received each task',
];

const assignlySolutions = [
  'NLP skill extraction from plain-text task descriptions',
  'Balanced workload checking against working hours and active tasks',
  'Explainable recommendations with concise reasons per candidate',
  'Early deadline-risk alerts based on remaining effort and progress',
  'Manager-approved reassignment with backup candidate comparison',
];

const coreFeatures = [
  {
    icon: 'psychology',
    title: 'AI Task Understanding',
    desc: 'Extracts required skills, complexity, and suggested effort range directly from task descriptions.',
  },
  {
    icon: 'balance',
    title: 'Skill & Workload Matching',
    desc: 'Checks verified skills, working hours, leave status, and current capacity before ranking candidates.',
  },
  {
    icon: 'lightbulb',
    title: 'Explainable Recommendations',
    desc: 'Shows clear, plain-language reasons why each candidate is ranked—plus any skill or load gap.',
  },
  {
    icon: 'account_tree',
    title: 'Team Task Decomposition',
    desc: 'Splits large projects into subtasks with dependencies and suggested assignees per slot.',
  },
  {
    icon: 'warning',
    title: 'Deadline-Risk Alerts',
    desc: 'Flags tasks at risk based on current progress, remaining effort, and approaching deadlines.',
  },
  {
    icon: 'swap_horiz',
    title: 'Smart Reassignment',
    desc: 'Suggests available backup candidates whenever someone becomes overloaded or unavailable.',
  },
];

const askAssiPillars = [
  {
    icon: 'shield_lock',
    title: 'Role-Scoped Data Security',
    desc: 'Answers are strictly filtered by your dashboard permissions. Employees see only their own tasks, Team Leads see only their assigned team, Managers get org-wide visibility, and Admins access system settings and user counts.',
  },
  {
    icon: 'insights',
    title: 'Live Task & Risk Insights',
    desc: 'Ask about overdue deadlines, unassigned tasks, team workload, and high-risk items directly in plain English or Roman Urdu.',
  },
  {
    icon: 'code',
    title: 'Built-In Coding & Technical Help',
    desc: 'Get clean, formatted code blocks and debugging help alongside your daily project workflows without switching tabs.',
  },
  {
    icon: 'admin_panel_settings',
    title: 'Instant Admin & System Overview',
    desc: 'Administrators can query role-wise user counts, skill taxonomy metrics, AI weighting settings, and working calendar schedules in seconds.',
  },
];

const workflowSteps = [
  { num: '01', title: 'Create Task', desc: 'Manager enters title, description, priority, and deadline.' },
  { num: '02', title: 'AI Analyzes', desc: 'System extracts skills, checks workload, and ranks candidates.' },
  { num: '03', title: 'Manager Approves', desc: 'Manager reviews explanation and approves or changes match.' },
  { num: '04', title: 'Track & Learn', desc: 'Progress monitored; completed feedback improves future matches.' },
];

const exampleRows = [
  { subtask: 'UI/UX Design', skill: 'UI/UX, Figma', assignee: 'Sara', load: 20, note: 'Available — balanced match' },
  { subtask: 'Frontend Development', skill: 'React, CSS', assignee: 'Ahmed', load: 30, note: 'Available — strong skill fit' },
  { subtask: 'Backend API', skill: 'Node.js, REST API', assignee: 'Ali', load: 40, note: 'Available — balanced match' },
  { subtask: 'Testing', skill: 'QA, Automation', assignee: 'Usman', load: 85, note: 'Flagged: Check capacity or schedule later', flagged: true },
];

const competitorRows = [
  { feature: 'NLP Task Skill Extraction', monday: 'Not confirmed', saviom: 'Not confirmed', kantata: 'Not confirmed', assignly: 'Core' },
  { feature: 'Skill & Workload Matching', monday: 'Partial', saviom: 'Yes', kantata: 'Yes', assignly: 'Core' },
  { feature: 'Explainable Candidate Reasons', monday: 'Not confirmed', saviom: 'Not confirmed', kantata: 'Not confirmed', assignly: 'Core' },
  { feature: 'Team Task Decomposition', monday: 'Manual', saviom: 'Planned', kantata: 'Yes', assignly: 'Planned' },
  { feature: 'Deadline-Risk Reassignment', monday: 'Not confirmed', saviom: 'Partial', kantata: 'Partial', assignly: 'Core' },
  { feature: 'Human-in-the-Loop Approval', monday: 'Yes', saviom: 'Yes', kantata: 'Yes', assignly: 'Core' },
];

const pricingPlans = [
  {
    name: 'Free',
    price: 'PKR 0',
    period: '/mo',
    desc: 'Small academic or early-stage teams exploring structured task allocation.',
    features: ['Up to 5 team members', 'Basic task board & list views', 'Manual & sample match scores', 'Basic workload summary'],
    cta: 'Get Started',
    to: '/register',
  },
  {
    name: 'Starter',
    price: 'PKR 2,999',
    period: '/mo',
    desc: 'Growing software houses and startups adopting explainable recommendations.',
    features: ['Up to 20 team members', 'NLP skill extraction preview', 'Workload balancing alerts', 'Risk & reassignment panel'],
    cta: 'Choose Starter',
    to: '/register',
    featured: true,
  },
  {
    name: 'Professional',
    price: 'PKR 7,999',
    period: '/mo',
    desc: 'Mid-sized agencies managing multi-skill projects and dependencies.',
    features: ['Up to 60 team members', 'Team task decomposition', 'What-If candidate comparison', 'Analytics & evaluation tab'],
    cta: 'Choose Professional',
    to: '/register',
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    desc: 'Larger organizations needing custom calendars, roles, and integrations.',
    features: ['Unlimited team members', 'Department & role controls', 'Custom working calendars', 'Dedicated deployment support'],
    cta: 'Contact Team',
    to: '/login',
  },
];

const teamMembers = [
  {
    name: '[Team Member 1 Name]',
    role: 'Co-Founder / AI & Backend Lead',
    desc: 'Focuses on NLP skill extraction, hybrid ranking evaluation (target: 85%+ precision on labelled test set), API design, and workload scoring logic.',
    chips: ['NLP & Matching', 'Backend API', 'Evaluation'],
  },
  {
    name: '[Team Member 2 Name]',
    role: 'Co-Founder / Frontend & Full-Stack Lead',
    desc: 'Focuses on the React workspace, flat UI architecture, interactive dashboards, team decomposition workflows, and state management.',
    chips: ['React UI', 'Dashboards', 'Full-Stack'],
  },
];

export default function LandingPage() {
  return (
    <div className="landing-page">
      {/* 2.2 Hero Section */}
      <section className="lp-section lp-bg-white lp-hero" id="hero">
        <div className="container">
          <div className="lp-hero-inner">
            <span className="lp-hero-pill">AI-Powered Workforce Management</span>
            <h1 className="hero-heading lp-hero-title">
              Right Task, Right Person, Right Time.
            </h1>
            <p className="lp-hero-subtitle">
              Assignly analyzes task requirements, checks employee skills and current workload, and recommends the best person or team—with clear reasons and manager approval.
            </p>
            <div className="lp-hero-actions">
              <Link to="/register" className="btn btn-primary btn-lg">Get Started</Link>
              <a href="#how-it-works" className="btn btn-secondary btn-lg">View Live Workflow</a>
            </div>
          </div>

          {/* Flat Bordered Dashboard Preview Frame */}
          <div className="lp-preview-frame" aria-label="Manager Dashboard Preview">
            <div className="lp-preview-bar">
              <div className="lp-preview-brand">
                <BrandLogo showWordmark={false} size={22} />
                <span>Assignly · Manager Workspace Preview</span>
              </div>
              <span className="badge badge-primary">Illustrative Example</span>
            </div>
            <div className="lp-preview-body">
              <div className="lp-preview-task">
                <div className="lp-preview-label">Active Project</div>
                <div className="lp-preview-task-title">Build E-Commerce Website</div>
                <div className="lp-preview-chips">
                  <span className="skill-chip skill-chip-primary">React</span>
                  <span className="skill-chip skill-chip-primary">Node.js</span>
                  <span className="skill-chip skill-chip-primary">UI/UX Design</span>
                  <span className="skill-chip skill-chip-primary">Testing</span>
                </div>
                <div className="lp-preview-meta-grid">
                  <div>
                    <span className="lp-preview-meta-key">Estimated Effort</span>
                    <span className="lp-preview-meta-val">160 hours</span>
                  </div>
                  <div>
                    <span className="lp-preview-meta-key">Assignment Type</span>
                    <span className="lp-preview-meta-val">Team (4 roles)</span>
                  </div>
                  <div>
                    <span className="lp-preview-meta-key">Approval</span>
                    <span className="lp-preview-meta-val">Manager Required</span>
                  </div>
                </div>
              </div>

              <div className="lp-preview-matches">
                <div className="lp-preview-label" style={{ marginBottom: 10 }}>Ranked Candidate Load Check</div>
                <div className="lp-match-list">
                  {previewMatches.map(m => (
                    <div key={m.name} className="lp-match-row">
                      <div className="lp-match-info">
                        <span className="lp-match-name">{m.name}</span>
                        <span className="lp-match-role">{m.role}</span>
                      </div>
                      <div className="lp-match-bar">
                        <WorkloadBar value={m.load} small />
                      </div>
                      <span className={`badge ${m.high ? 'badge-danger' : 'badge-success'}`}>
                        {m.high ? 'High' : 'OK'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2.3 Target Users Strip */}
      <section className="lp-strip">
        <div className="container">
          <p className="lp-strip-text">
            <strong>Built for:</strong> Software Houses · Startups &amp; SMEs · Hybrid Teams · Project-Based Agencies
          </p>
        </div>
      </section>

      {/* 2.4 Problem vs Solution */}
      <section className="lp-section lp-bg-white" id="problem-solution">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="page-title">Manual Allocation vs. Assignly</h2>
            <p className="lp-section-desc">
              Replacing guesswork and hidden overload with structured, explainable assignment decisions.
            </p>
          </div>
          <div className="lp-compare-cards">
            <div className="lp-flat-card">
              <div className="lp-card-heading-row">
                <span className="badge badge-danger">Manual Allocation Problems</span>
              </div>
              <ul className="lp-bullet-list">
                {manualProblems.map((item, i) => (
                  <li key={i}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--danger)' }}>close</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lp-flat-card lp-flat-card-accent">
              <div className="lp-card-heading-row">
                <span className="badge badge-success">How Assignly Helps</span>
              </div>
              <ul className="lp-bullet-list">
                {assignlySolutions.map((item, i) => (
                  <li key={i}>
                    <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--success)' }}>check</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2.5 Core Features 3x2 */}
      <section className="lp-section lp-bg-app" id="features">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="page-title">Core Features</h2>
            <p className="lp-section-desc">
              Focused modules covering task analysis, matching, risk alerts, and human-approved reassignment.
            </p>
          </div>
          <div className="lp-features-grid">
            {coreFeatures.map(f => (
              <div key={f.title} className="lp-flat-card">
                <div className="lp-feature-icon">
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>{f.icon}</span>
                </div>
                <h3 className="card-title">{f.title}</h3>
                <p className="lp-card-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ask Assi Showcase Section */}
      <section className="lp-section lp-bg-white" id="ask-assi">
        <div className="container">
          <div className="lp-section-header">
            <span className="badge badge-primary" style={{ marginBottom: 8, display: 'inline-block' }}>
              Built-In AI Assistant
            </span>
            <h2 className="page-title">Meet Ask Assi - Your Built-In AI Workspace Assistant</h2>
            <p className="lp-section-desc">
              Embedded directly in the left sidebar of every Assignly dashboard — Employee, Team Lead, Manager, and Admin — for instant, role-scoped answers.
            </p>
          </div>

          <div className="lp-compare-cards" style={{ alignItems: 'stretch' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {askAssiPillars.map(pillar => (
                <div key={pillar.title} className="lp-flat-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>
                      {pillar.icon}
                    </span>
                    <h3 className="card-title">{pillar.title}</h3>
                  </div>
                  <p className="lp-card-desc">{pillar.desc}</p>
                </div>
              ))}
            </div>

            <div className="lp-flat-card lp-flat-card-accent" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>
                    smart_toy
                  </span>
                  <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>Ask Assi · Live Preview</strong>
                </div>
                <span className="badge badge-success">Manager Role</span>
              </div>

              <div
                style={{
                  alignSelf: 'flex-end',
                  backgroundColor: 'var(--primary)',
                  color: '#ffffff',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                  maxWidth: '85%',
                }}
              >
                High risk aur unassigned tasks kaun se hain?
              </div>

              <div
                style={{
                  backgroundColor: 'var(--bg-surface, #ffffff)',
                  border: '1px solid var(--border-default, #e2e8f0)',
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 13,
                }}
              >
                <p style={{ margin: '0 0 10px', color: 'var(--text-primary)' }}>
                  Here is the current summary of flagged tasks in your workspace:
                </p>
                <div className="table-wrap">
                  <table className="data-table" style={{ fontSize: 12 }}>
                    <thead>
                      <tr>
                        <th>Task</th>
                        <th>Assignee</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Payment API Integration</td>
                        <td>Unassigned</td>
                        <td><span className="badge badge-warning">Action Needed</span></td>
                      </tr>
                      <tr>
                        <td>QA Regression Suite</td>
                        <td>Usman (85% load)</td>
                        <td><span className="badge badge-danger">High Risk</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2.6 How It Works (4-Step Horizontal Flow) */}
      <section className="lp-section lp-bg-app" id="how-it-works">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="page-title">How It Works</h2>
            <p className="lp-section-desc">
              A four-step decision loop keeping managers in full control of every assignment.
            </p>
          </div>
          <div className="lp-steps-grid">
            {workflowSteps.map(s => (
              <div key={s.num} className="lp-step-card">
                <div className="lp-step-num">{s.num}</div>
                <h3 className="card-title">{s.title}</h3>
                <p className="lp-card-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2.7 Real-Life Example Section */}
      <section className="lp-section lp-bg-white" id="example">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="page-title">Real-Life Example: E-Commerce Website</h2>
            <p className="lp-section-desc">
              Illustrative breakdown showing how subtasks are matched to team members while flagging capacity risks.
            </p>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subtask</th>
                  <th>Required Skills</th>
                  <th>Candidate</th>
                  <th style={{ minWidth: 180 }}>Current Workload</th>
                  <th>System Note</th>
                </tr>
              </thead>
              <tbody>
                {exampleRows.map(row => (
                  <tr key={row.subtask} style={row.flagged ? { background: '#FEF2F2' } : undefined}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.subtask}</td>
                    <td>{row.skill}</td>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{row.assignee}</td>
                    <td><WorkloadBar value={row.load} small /></td>
                    <td>
                      <span className={`badge ${row.flagged ? 'badge-danger' : 'badge-success'}`}>
                        {row.note}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 2.8 Competitor Comparison Table */}
      <section className="lp-section lp-bg-app" id="comparison">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="page-title">Platform Comparison</h2>
            <p className="lp-section-desc">
              How the proposed Assignly FYP scope compares on allocation-specific capabilities.
            </p>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Capability</th>
                  <th>monday.com</th>
                  <th>SAVIOM</th>
                  <th>Kantata</th>
                  <th style={{ color: 'var(--primary)' }}>Assignly (Proposed)</th>
                </tr>
              </thead>
              <tbody>
                {competitorRows.map(r => (
                  <tr key={r.feature}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{r.feature}</td>
                    <td>{r.monday}</td>
                    <td>{r.saviom}</td>
                    <td>{r.kantata}</td>
                    <td>
                      <span className={`badge ${r.assignly === 'Core' ? 'badge-primary' : 'badge-neutral'}`}>
                        {r.assignly}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="lp-footnote">
            Note: Third-party statuses reflect publicly known product positioning and are marked &ldquo;Not confirmed&rdquo; where documentation was not verified.
          </p>
        </div>
      </section>

      {/* 2.9 Pricing Section (4-Column Flat Cards) */}
      <section className="lp-section lp-bg-white" id="pricing">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="page-title">Illustrative Pricing Plans</h2>
            <p className="lp-section-desc">
              Simple flat tiers proposed for the business-model portion of the project.
            </p>
          </div>
          <div className="lp-pricing-grid">
            {pricingPlans.map(plan => (
              <div
                key={plan.name}
                className={`lp-pricing-card ${plan.featured ? 'lp-pricing-featured' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <h3 className="card-title">{plan.name}</h3>
                  {plan.featured && <span className="badge badge-primary">Highlighted</span>}
                </div>
                <div className="lp-price-row">
                  <span className="lp-price-amount">{plan.price}</span>
                  {plan.period && <span className="lp-price-period">{plan.period}</span>}
                </div>
                <p className="lp-card-desc">{plan.desc}</p>
                <ul className="lp-plan-features">
                  {plan.features.map(feat => (
                    <li key={feat}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={plan.to}
                  className={`btn ${plan.featured ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ width: '100%', marginTop: 'auto' }}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
          <p className="lp-footnote" style={{ textAlign: 'center' }}>
            Note: Pricing tiers are illustrative FYP business-model assumptions.
          </p>
        </div>
      </section>

      {/* 2.10 Team Section */}
      <section className="lp-section lp-bg-app" id="team">
        <div className="container">
          <div className="lp-section-header">
            <h2 className="page-title">Project Team</h2>
            <p className="lp-section-desc">
              Final Year Project contributors building Assignly end-to-end.
            </p>
          </div>
          <div className="lp-team-grid">
            {teamMembers.map(member => (
              <div key={member.role} className="lp-flat-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <span className="avatar avatar-lg">
                    <span className="material-symbols-outlined" style={{ fontSize: 22 }}>person</span>
                  </span>
                  <div>
                    <h3 className="card-title">{member.name}</h3>
                    <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 500 }}>{member.role}</div>
                  </div>
                </div>
                <p className="lp-card-desc">{member.desc}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                  {member.chips.map(c => (
                    <span key={c} className="skill-chip">{c}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2.11 Final CTA Banner */}
      <section className="lp-cta-banner">
        <div className="container lp-cta-inner">
          <h2 className="page-title">Ready to balance workloads and assign tasks smarter?</h2>
          <p className="lp-cta-desc">
            Sign in with a demo role (Manager, Team Lead, Employee, or Admin) to explore the full Assignly workflow.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/login" className="btn btn-primary btn-lg">Launch Assignly</Link>
            <Link to="/register" className="btn btn-secondary btn-lg">Create Account</Link>
          </div>
        </div>
      </section>
    </div>
  );
}