import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { WorkloadBar } from '../../components/ui/FlatUI';
import './LandingPage.css';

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

const pricingFaqs = [
    {
        q: 'Are real payments processed in this preview?',
        a: 'No. Assignly.AI is currently running in Demo Mode with client-side mock data so you can explore every role without a credit card.',
    },
    {
        q: 'Can managers override AI assignment suggestions?',
        a: 'Yes. Every recommendation uses a human-in-the-loop workflow—managers always review the reasoning and approve or change the assignee.',
    },
    {
        q: 'Which plan fits student or academic teams?',
        a: 'The Free tier supports up to 5 team members with core task views, basic match scores, and workload tracking.',
    },
    {
        q: 'Where can I read billing and refund details?',
        a: 'Full terms for future paid subscriptions are outlined in our Refund & Billing Policy linked below.',
    },
];

const PAGE_META = {
    features: {
        eyebrow: 'Platform Capabilities',
        title: 'Core Features',
        subtitle: 'Focused modules covering NLP task analysis, skill and workload matching, risk alerts, and human-approved reassignment.',
    },
    'how-it-works': {
        eyebrow: 'Workflow',
        title: 'How Assignly Works',
        subtitle: 'A four-step decision loop that analyzes requirements, checks real capacity, and keeps managers in full control.',
    },
    comparison: {
        eyebrow: 'Platform Comparison',
        title: 'Assignly vs. Existing Tools',
        subtitle: 'Side-by-side look at allocation-specific capabilities compared with general work and resource management platforms.',
    },
    pricing: {
        eyebrow: 'Plans & Billing',
        title: 'Illustrative Pricing Plans',
        subtitle: 'Simple flat tiers proposed for the business-model portion of the Assignly.AI platform.',
    },
};

export default function PublicSectionPage({ section = 'features' }) {
    const meta = PAGE_META[section] || PAGE_META.features;

    useEffect(() => {
        document.title = `${meta.title} — Assignly`;
        window.scrollTo(0, 0);
    }, [meta.title, section]);

    return (
        <div className="landing-page">
            <style>{`
        .ps-header {
          background: #FFFFFF;
          border-bottom: 1px solid #E2E8F0;
          padding: 40px 0 36px;
        }
        .ps-back {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary, #475569);
          text-decoration: none;
          margin-bottom: 16px;
        }
        .ps-back:hover {
          color: var(--primary, #2563EB);
        }
        .ps-eyebrow {
          display: inline-block;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--primary, #2563EB);
          margin-bottom: 8px;
        }
        .ps-title {
          font-size: 34px;
          line-height: 1.2;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: var(--text-primary, #0F172A);
          margin: 0 0 10px;
        }
        .ps-subtitle {
          font-size: 16px;
          line-height: 1.6;
          color: var(--text-secondary, #475569);
          max-width: 680px;
          margin: 0;
        }
        .ps-faq-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }
        .ps-faq-item {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 20px;
        }
        .ps-faq-item h3 {
          font-size: 15px;
          font-weight: 600;
          color: var(--text-primary, #0F172A);
          margin: 0 0 6px;
        }
        .ps-faq-item p {
          font-size: 13.5px;
          line-height: 1.6;
          color: var(--text-secondary, #475569);
          margin: 0;
        }
        @media (max-width: 768px) {
          .ps-title {
            font-size: 28px;
          }
          .ps-faq-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

            {/* Page Header */}
            <section className="ps-header">
                <div className="container">
                    <Link to="/" className="ps-back">
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
                        Back to Home
                    </Link>
                    <div>
                        <span className="ps-eyebrow">{meta.eyebrow}</span>
                        <h1 className="ps-title">{meta.title}</h1>
                        <p className="ps-subtitle">{meta.subtitle}</p>
                    </div>
                </div>
            </section>

            {/* FEATURES PAGE */}
            {section === 'features' && (
                <>
                    <section className="lp-section lp-bg-app">
                        <div className="container">
                            <div className="lp-features-grid">
                                {coreFeatures.map(f => (
                                    <div key={f.title} className="lp-flat-card">
                                        <div className="lp-feature-icon">
                                            <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--primary)' }}>{f.icon}</span>
                                        </div>
                                        <h2 className="card-title">{f.title}</h2>
                                        <p className="lp-card-desc">{f.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="lp-section lp-bg-white">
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
                </>
            )}

            {/* HOW IT WORKS PAGE */}
            {section === 'how-it-works' && (
                <>
                    <section className="lp-section lp-bg-white">
                        <div className="container">
                            <div className="lp-steps-grid">
                                {workflowSteps.map(s => (
                                    <div key={s.num} className="lp-step-card">
                                        <div className="lp-step-num">{s.num}</div>
                                        <h2 className="card-title">{s.title}</h2>
                                        <p className="lp-card-desc">{s.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="lp-section lp-bg-app">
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
                </>
            )}

            {/* COMPARISON PAGE */}
            {section === 'comparison' && (
                <>
                    <section className="lp-section lp-bg-white">
                        <div className="container">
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

                    <section className="lp-section lp-bg-app">
                        <div className="container">
                            <div className="lp-section-header">
                                <h2 className="page-title">Why Teams Switch From Manual Allocation</h2>
                                <p className="lp-section-desc">
                                    Key operational differences between ad-hoc assignment and Assignly&rsquo;s explainable engine.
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
                </>
            )}

            {/* PRICING PAGE */}
            {section === 'pricing' && (
                <>
                    <section className="lp-section lp-bg-app">
                        <div className="container">
                            <div className="lp-pricing-grid">
                                {pricingPlans.map(plan => (
                                    <div
                                        key={plan.name}
                                        className={`lp-pricing-card ${plan.featured ? 'lp-pricing-featured' : ''}`}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                                            <h2 className="card-title">{plan.name}</h2>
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
                                Note: Pricing tiers are illustrative FYP business-model assumptions.{' '}
                                <Link to="/refund-policy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', fontWeight: 500 }}>
                                    View Refund &amp; Billing Policy
                                </Link>
                            </p>
                        </div>
                    </section>

                    <section className="lp-section lp-bg-white">
                        <div className="container">
                            <div className="lp-section-header">
                                <h2 className="page-title">Frequently Asked Questions</h2>
                                <p className="lp-section-desc">
                                    Quick answers about plans, demo mode, and how billing works.
                                </p>
                            </div>
                            <div className="ps-faq-grid">
                                {pricingFaqs.map(item => (
                                    <div key={item.q} className="ps-faq-item">
                                        <h3>{item.q}</h3>
                                        <p>{item.a}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                </>
            )}

            {/* Bottom CTA Banner */}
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