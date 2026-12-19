import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LOGO_URL } from '../../types/constants';
import './LandingPage.css';

const features = [
  { icon: 'auto_awesome', title: 'AI-Powered Task Matching', desc: 'Automatically find the best-suited employee for any task based on skills, workload, and performance.' },
  { icon: 'balance', title: 'Smart Workload Balancing', desc: 'Distribute work evenly across your team with intelligent capacity tracking and recommendations.' },
  { icon: 'psychology', title: 'Explainable AI Recommendations', desc: 'Understand exactly why each candidate is recommended with transparent AI reasoning.' },
  { icon: 'group_work', title: 'Team Task Management', desc: 'Manage complex multi-person projects with skill-based role assignment and progress tracking.' },
  { icon: 'warning', title: 'Deadline Risk Detection', desc: 'Get early warnings when tasks are at risk of missing deadlines based on progress and workload.' },
  { icon: 'swap_horiz', title: 'Smart Reassignment', desc: 'When risks are detected, get AI-powered suggestions for reassigning tasks to maintain delivery.' },
  { icon: 'school', title: 'Skill Gap Detection', desc: 'Identify skill gaps across your organization and make informed hiring and training decisions.' },
  { icon: 'bar_chart', title: 'Workforce Analytics', desc: 'Gain deep insights into team productivity, skill utilization, and task completion trends.' },
  { icon: 'trending_up', title: 'Predictive Workforce Planning', desc: 'Forecast future workload and capacity to plan ahead and avoid bottlenecks.' },
];

const steps = [
  { num: '01', title: 'Create a Task', desc: 'Manager enters task details, required skills, priority, estimated effort, and deadline.', icon: 'add_task' },
  { num: '02', title: 'AI Understands the Task', desc: 'The system analyzes skills, difficulty, effort, priority, and assignment type.', icon: 'neurology' },
  { num: '03', title: 'AI Analyzes Employees', desc: 'Compare employees based on skills, availability, workload, performance, and experience.', icon: 'person_search' },
  { num: '04', title: 'Best Candidates Recommended', desc: 'Display match scores, ranked candidates, and detailed recommendation explanations.', icon: 'recommend' },
  { num: '05', title: 'Manager Approves Assignment', desc: 'Accept recommendation, compare candidates, manually select, or run a What-If simulation.', icon: 'approval' },
  { num: '06', title: 'Employee Works on Task', desc: 'Employee receives the task, updates progress, and submits completed work.', icon: 'engineering' },
  { num: '07', title: 'Risk Detection & Smart Decisions', desc: 'System identifies deadline risks, low progress, and employee overload — and suggests reassignment.', icon: 'shield' },
];

const faqs = [
  { q: 'What is Assignly AI?', a: 'Assignly AI is an AI-powered workforce intelligence platform that helps organizations assign the right task to the right employee based on skills, workload, availability, performance, and experience.' },
  { q: 'How does AI task assignment work?', a: 'When a manager creates a task, our AI engine analyzes the required skills, priority, and effort. It then evaluates all available employees using a weighted scoring algorithm covering skill match, availability, workload, performance, and experience to recommend the best candidates.' },
  { q: 'How are employees matched with tasks?', a: 'Employees are scored using five weighted factors: Skill Match (40%), Availability (20%), Workload Balance (15%), Performance (15%), and Similar Experience (10%). The system ranks all candidates and provides detailed explanations for each recommendation.' },
  { q: 'Can managers override AI recommendations?', a: 'Absolutely. Managers can accept the AI recommendation, compare candidates side-by-side, manually select any employee, or run a What-If simulation to see the projected impact of different assignments.' },
  { q: 'Does Assignly AI support team tasks?', a: 'Yes. For complex projects requiring multiple skill sets, Assignly AI can recommend optimal team compositions with skill coverage analysis, individual workload tracking, and dependency management.' },
  { q: 'How does workload balancing work?', a: 'The system continuously tracks each employee\'s current workload as a percentage of capacity. When tasks are assigned, workload is automatically recalculated. The system flags employees who are approaching overload and suggests alternatives.' },
  { q: 'What happens when a task becomes at risk?', a: 'The system monitors progress against deadlines. When a task is detected as at-risk, it generates an alert with the risk reason and recommends alternative candidates for smart reassignment.' },
  { q: 'What is included in each pricing plan?', a: 'Starter is free for up to 10 members with basic features. Professional ($19/user/mo) adds advanced AI, workload intelligence, and analytics for up to 50 members. Enterprise offers unlimited members, predictive planning, and custom integrations.' },
  { q: 'Do users need technical knowledge?', a: 'No. Assignly AI is designed for managers, team leads, and employees of all technical backgrounds. The interface is intuitive and all AI recommendations come with plain-language explanations.' },
];

export default function LandingPage() {
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [openFaq, setOpenFaq] = useState(null);
  const [previewTab, setPreviewTab] = useState('manager');

  return (
    <div className="landing-page">
      {/* Background Orbs */}
      <div className="landing-bg-orbs">
        <div className="orb orb-primary" />
        <div className="orb orb-tertiary" />
      </div>

      {/* Hero Section */}
      <section className="hero-section" id="hero">
        <div className="hero-grid">
          <div className="hero-content animate-fade-up">
            <div className="hero-badge">
              <span className="material-symbols-outlined animate-pulse" style={{ fontSize: 16, color: 'var(--tertiary)' }}>auto_awesome</span>
              Assignly Intelligence v2.0
            </div>
            <h1 className="text-display-lg hero-title">
              Assign Smarter.<br />
              <span style={{ color: 'var(--primary)' }}>Work Better.</span>
            </h1>
            <p className="text-body-lg hero-subtitle">
              Transform your workforce management with AI-powered task matching. Assignly analyzes skills, availability, and workload to find the perfect person for every job, instantly.
            </p>
            <div className="hero-actions">
              <Link to="/signup" className="btn btn-primary btn-lg">Get Started</Link>
              <a href="#how-it-works" className="btn btn-secondary btn-lg" onClick={(e) => { e.preventDefault(); document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' }); }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>play_circle</span>
                See How It Works
              </a>
            </div>
          </div>

          {/* Matching Engine Visual */}
          <div className="hero-visual animate-fade-up" style={{ animationDelay: '0.2s' }}>
            <div className="hero-engine-card">
              <div className="engine-header">
                <div className="engine-dots">
                  <span className="dot dot-red" />
                  <span className="dot dot-blue" />
                  <span className="dot dot-gray" />
                </div>
                <span className="text-label-md" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Matching Engine</span>
              </div>
              <div className="engine-body">
                {/* Task Card */}
                <div className="engine-task-card">
                  <div className="text-label-md" style={{ color: 'var(--primary)' }}>New Task</div>
                  <div className="text-headline-lg-mobile" style={{ color: 'var(--on-surface)' }}>Q3 Financial Audit</div>
                  <div className="engine-tags">
                    <span className="engine-tag">Finance</span>
                    <span className="engine-tag engine-tag-priority">High Priority</span>
                  </div>
                </div>
                {/* Connector */}
                <div className="engine-connector">
                  <div className="engine-connector-dot">
                    <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--tertiary)' }}>neurology</span>
                  </div>
                </div>
                {/* Match Card */}
                <div className="engine-match-card">
                  <div className="engine-match-header">
                    <div className="engine-match-user">
                      <div className="engine-avatar">JD</div>
                      <div>
                        <div className="text-headline-lg-mobile" style={{ color: 'var(--on-surface)' }}>Jane Doe</div>
                        <div className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Sr. Financial Analyst</div>
                      </div>
                    </div>
                    <div className="engine-score">
                      <div className="text-display-lg" style={{ color: 'var(--tertiary-container)', lineHeight: 1 }}>98%</div>
                      <div className="text-caption" style={{ color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Match</div>
                    </div>
                  </div>
                  <div className="engine-metrics">
                    <div className="engine-metric">
                      <div className="engine-metric-header">
                        <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Skill Alignment</span>
                        <span className="text-caption" style={{ color: 'var(--secondary)' }}>Excellent</span>
                      </div>
                      <div className="progress-bar"><div className="progress-bar-fill" style={{ width: '95%', background: 'var(--secondary)' }} /></div>
                    </div>
                    <div className="engine-metric">
                      <div className="engine-metric-header">
                        <span className="text-caption" style={{ color: 'var(--on-surface-variant)' }}>Availability</span>
                        <span className="text-caption" style={{ color: 'var(--primary)' }}>High</span>
                      </div>
                      <div className="progress-bar"><div className="progress-bar-fill" style={{ width: '80%' }} /></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="section" id="problem">
        <div className="container">
          <div className="section-header">
            <h2 className="text-headline-lg section-title">The Problem with Manual Task Assignment</h2>
            <p className="text-body-lg section-subtitle">Organizations waste valuable time and talent when task assignment is manual and uninformed.</p>
          </div>
          <div className="problems-grid">
            {[
              { icon: 'schedule', text: 'Manual task assignment takes time and delays delivery' },
              { icon: 'local_fire_department', text: 'Employees become overloaded without visibility' },
              { icon: 'search_off', text: 'Skills may not always be considered when assigning' },
              { icon: 'help', text: 'Managers may not know who is best suited for a task' },
              { icon: 'timer_off', text: 'Deadline risks are detected too late to act' },
              { icon: 'unarchive', text: 'Workload is distributed unevenly across the team' },
            ].map((p, i) => (
              <div key={i} className="problem-card">
                <span className="material-symbols-outlined" style={{ fontSize: 24, color: 'var(--error)' }}>{p.icon}</span>
                <p className="text-body-md" style={{ color: 'var(--on-surface-variant)' }}>{p.text}</p>
              </div>
            ))}
          </div>
          <div className="solution-banner">
            <span className="material-symbols-outlined" style={{ fontSize: 32, color: 'var(--primary)' }}>auto_awesome</span>
            <div>
              <h3 className="text-headline-md" style={{ color: 'var(--on-surface)' }}>Assignly AI Solves This</h3>
              <p className="text-body-md" style={{ color: 'var(--on-surface-variant)' }}>Our AI-powered workforce intelligence analyzes skills, workload, availability, performance, and experience to recommend the best person for every task — instantly and transparently.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section section-alt" id="features">
        <div className="container">
          <div className="section-header">
            <span className="text-label-md" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Features</span>
            <h2 className="text-headline-lg section-title">Everything You Need for Smarter Assignments</h2>
          </div>
          <div className="features-grid">
            {features.map((f, i) => (
              <div key={i} className="feature-card">
                <div className="feature-icon-wrap">
                  <span className="material-symbols-outlined" style={{ fontSize: 24 }}>{f.icon}</span>
                </div>
                <h3 className="text-body-lg" style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{f.title}</h3>
                <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <span className="text-label-md" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>How It Works</span>
            <h2 className="text-headline-lg section-title">From Task to Assignment in Minutes</h2>
            <p className="text-body-lg section-subtitle">Assignly AI streamlines the entire task assignment workflow with intelligent automation.</p>
          </div>
          <div className="steps-timeline">
            {steps.map((s, i) => (
              <div key={i} className="step-item">
                <div className="step-number">{s.num}</div>
                <div className="step-content">
                  <div className="step-icon-wrap">
                    <span className="material-symbols-outlined" style={{ fontSize: 24 }}>{s.icon}</span>
                  </div>
                  <h3 className="text-body-lg" style={{ fontWeight: 600, color: 'var(--on-surface)' }}>{s.title}</h3>
                  <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>{s.desc}</p>
                </div>
                {i < steps.length - 1 && <div className="step-connector" />}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Intelligence */}
      <section className="section section-alt" id="ai-intelligence">
        <div className="container">
          <div className="section-header">
            <span className="text-label-md" style={{ color: 'var(--tertiary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>AI Intelligence</span>
            <h2 className="text-headline-lg section-title">More Than Just a Task Manager</h2>
            <p className="text-body-lg section-subtitle">Assignly AI uses advanced workforce intelligence to make decisions that are transparent, fair, and explainable.</p>
          </div>
          <div className="ai-demo-grid">
            <div className="ai-flow-card card-ai">
              <h3 className="text-headline-md" style={{ color: 'var(--on-surface)', marginBottom: 16 }}>
                <span className="material-symbols-outlined filled" style={{ color: 'var(--tertiary)', marginRight: 8 }}>psychology</span>
                How AI Decides
              </h3>
              <div className="ai-flow-steps">
                <div className="ai-flow-step"><span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>description</span><span>Task Information</span></div>
                <span className="material-symbols-outlined" style={{ color: 'var(--outline-variant)' }}>arrow_downward</span>
                <div className="ai-flow-step"><span className="material-symbols-outlined" style={{ color: 'var(--primary)' }}>analytics</span><span>Task Analysis</span></div>
                <span className="material-symbols-outlined" style={{ color: 'var(--outline-variant)' }}>arrow_downward</span>
                <div className="ai-flow-step"><span className="material-symbols-outlined" style={{ color: 'var(--tertiary)' }}>group</span><span>Employee Intelligence</span></div>
                <span className="material-symbols-outlined" style={{ color: 'var(--outline-variant)' }}>arrow_downward</span>
                <div className="ai-flow-step ai-flow-highlight"><span className="material-symbols-outlined" style={{ color: 'var(--on-primary)' }}>auto_awesome</span><span>AI Match Score</span></div>
              </div>
            </div>
            <div className="ai-explain-card card-ai">
              <h3 className="text-body-lg" style={{ fontWeight: 600, color: 'var(--on-surface)', marginBottom: 16 }}>
                <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)', marginRight: 8 }}>lightbulb</span>
                Explainable AI
              </h3>
              <div className="ai-explain-header">
                <p className="text-body-md" style={{ color: 'var(--on-surface)', fontWeight: 500 }}>Why was Ahmed recommended?</p>
              </div>
              <div className="ai-reasons">
                {[
                  'Strong skill match — proficient in React & D3.js',
                  'Currently available with 90% capacity',
                  'Balanced workload at 45%',
                  'High performance track record (90% overall)',
                  'Completed 3 similar tasks successfully',
                ].map((r, i) => (
                  <div key={i} className="ai-reason">
                    <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--primary)' }}>check_circle</span>
                    <span className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>{r}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard Preview */}
      <section className="section" id="preview">
        <div className="container">
          <div className="section-header">
            <h2 className="text-headline-lg section-title">See Assignly AI in Action</h2>
            <p className="text-body-lg section-subtitle">Explore the dashboards designed for every role in your organization.</p>
          </div>
          <div className="preview-tabs">
            {['manager', 'teamLead', 'employee'].map(tab => (
              <button key={tab} className={`preview-tab ${previewTab === tab ? 'active' : ''}`} onClick={() => setPreviewTab(tab)}>
                {tab === 'manager' ? 'Manager' : tab === 'teamLead' ? 'Team Lead' : 'Employee'}
              </button>
            ))}
          </div>
          <div className="preview-content card">
            <div className="preview-placeholder">
              <span className="material-symbols-outlined" style={{ fontSize: 48, color: 'var(--primary)', opacity: 0.3 }}>desktop_windows</span>
              <p className="text-body-lg" style={{ color: 'var(--on-surface-variant)', marginTop: 16 }}>
                {previewTab === 'manager' && 'Manager Dashboard — Track tasks, view AI recommendations, monitor team workload, and access analytics.'}
                {previewTab === 'teamLead' && 'Team Lead Dashboard — Monitor your team, track task progress, view workload distribution, and manage projects.'}
                {previewTab === 'employee' && 'Employee Dashboard — View assigned tasks, update progress, track deadlines, and see performance insights.'}
              </p>
              <Link to="/signup" className="btn btn-primary" style={{ marginTop: 24 }}>Try it Live →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="section section-alt" id="benefits">
        <div className="container">
          <div className="section-header">
            <h2 className="text-headline-lg section-title">Why Teams Choose Assignly AI</h2>
          </div>
          <div className="benefits-grid">
            {[
              { icon: 'speed', title: 'Faster Assignment Decisions', value: '5x faster', desc: 'Reduce task assignment time from hours to minutes' },
              { icon: 'balance', title: 'Better Workload Distribution', value: '40%', desc: 'More balanced workload across team members' },
              { icon: 'psychology', title: 'Improved Skill Utilization', value: '85%', desc: 'Better match between skills and task requirements' },
              { icon: 'warning', title: 'Early Risk Detection', value: '3 days', desc: 'Average early warning before deadline risk' },
              { icon: 'insights', title: 'Data-Driven Management', value: '92%', desc: 'Manager satisfaction with AI recommendations' },
              { icon: 'visibility', title: 'Better Workforce Visibility', value: '360°', desc: 'Complete view of team capacity and skills' },
            ].map((b, i) => (
              <div key={i} className="benefit-card card">
                <span className="material-symbols-outlined" style={{ fontSize: 28, color: 'var(--primary)' }}>{b.icon}</span>
                <h3 className="text-body-lg" style={{ fontWeight: 600, color: 'var(--on-surface)', marginTop: 12 }}>{b.title}</h3>
                <div className="text-headline-lg" style={{ color: 'var(--primary)', marginTop: 4 }}>{b.value}</div>
                <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="section" id="pricing">
        <div className="container">
          <div className="section-header">
            <span className="text-label-md" style={{ color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Pricing</span>
            <h2 className="text-headline-lg section-title">Simple, Transparent Pricing</h2>
            <p className="text-body-lg section-subtitle">Choose the plan that fits your team. No hidden fees.</p>
          </div>
          <div className="billing-toggle">
            <button className={`billing-btn ${billingCycle === 'monthly' ? 'active' : ''}`} onClick={() => setBillingCycle('monthly')}>Monthly</button>
            <button className={`billing-btn ${billingCycle === 'yearly' ? 'active' : ''}`} onClick={() => setBillingCycle('yearly')}>
              Yearly <span className="billing-save">Save 20%</span>
            </button>
          </div>
          <div className="pricing-grid">
            {/* Starter */}
            <div className="pricing-card card">
              <h3 className="text-headline-md" style={{ color: 'var(--on-surface)' }}>Starter</h3>
              <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>For small teams and startups.</p>
              <div className="pricing-price">
                <span className="text-display-lg">$0</span>
                <span className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>/month</span>
              </div>
              <ul className="pricing-features">
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Up to 10 team members</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Basic task management</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>AI task recommendations</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Workload overview</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Basic analytics</li>
              </ul>
              <Link to="/signup" className="btn btn-outline" style={{ width: '100%' }}>Get Started</Link>
            </div>
            {/* Professional */}
            <div className="pricing-card pricing-card-popular card">
              <div className="pricing-popular-badge">Most Popular</div>
              <h3 className="text-headline-md" style={{ color: 'var(--on-surface)' }}>Professional</h3>
              <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>For growing teams.</p>
              <div className="pricing-price">
                <span className="text-display-lg">${billingCycle === 'yearly' ? '15' : '19'}</span>
                <span className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>/user/month</span>
              </div>
              <ul className="pricing-features">
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Up to 50 team members</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Advanced AI recommendations</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Workload intelligence</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Team task management</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Deadline risk detection</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Smart reassignment</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Advanced analytics</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Skill insights</li>
              </ul>
              <Link to="/signup?plan=professional" className="btn btn-primary" style={{ width: '100%' }}>Start Free Trial</Link>
            </div>
            {/* Enterprise */}
            <div className="pricing-card card">
              <h3 className="text-headline-md" style={{ color: 'var(--on-surface)' }}>Enterprise</h3>
              <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)', marginTop: 4 }}>For large organizations.</p>
              <div className="pricing-price">
                <span className="text-display-lg" style={{ fontSize: 36 }}>Custom</span>
              </div>
              <ul className="pricing-features">
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Unlimited team members</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Predictive workforce planning</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Advanced analytics</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Organization-wide skill intel</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Custom integrations</li>
                <li><span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>check</span>Priority support</li>
              </ul>
              <Link to="/contact" className="btn btn-outline" style={{ width: '100%' }}>Contact Sales</Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section section-alt" id="faq">
        <div className="container">
          <div className="section-header">
            <h2 className="text-headline-lg section-title">Frequently Asked Questions</h2>
          </div>
          <div className="faq-list">
            {faqs.map((faq, i) => (
              <div key={i} className={`faq-item ${openFaq === i ? 'open' : ''}`}>
                <button className="faq-question" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                  <span className="text-body-md" style={{ fontWeight: 500, color: 'var(--on-surface)', textAlign: 'left' }}>{faq.q}</span>
                  <span className="material-symbols-outlined faq-chevron">{openFaq === i ? 'expand_less' : 'expand_more'}</span>
                </button>
                {openFaq === i && (
                  <div className="faq-answer animate-fade-in">
                    <p className="text-body-sm" style={{ color: 'var(--on-surface-variant)' }}>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-content">
            <h2 className="text-headline-lg" style={{ color: 'var(--on-primary)', textAlign: 'center' }}>Ready to Assign Work Smarter?</h2>
            <p className="text-body-lg" style={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center', maxWidth: 600, margin: '16px auto 0' }}>
              Use AI-powered workforce intelligence to match the right people with the right work.
            </p>
            <div className="cta-actions">
              <Link to="/signup" className="btn btn-lg" style={{ background: '#fff', color: 'var(--primary)', fontWeight: 600 }}>Get Started</Link>
              <a href="#features" className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>Explore the Platform</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
