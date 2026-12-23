import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const DEMO_EMAIL = 'contact@assignly.com';
const LAST_UPDATED = 'December 23, 2026';

const LEGAL_NAV = [
    { key: 'privacy', label: 'Privacy Policy', path: '/privacy-policy' },
    { key: 'terms', label: 'Terms & Conditions', path: '/terms' },
    { key: 'cookies', label: 'Cookie Policy', path: '/cookie-policy' },
    { key: 'refund', label: 'Refund & Billing Policy', path: '/refund-policy' },
    { key: 'security', label: 'Security & AI Policy', path: '/security' },
];

const LEGAL_CONTENT = {
    privacy: {
        title: 'Privacy Policy',
        subtitle:
            'How Assignly.AI collects, uses, stores, and protects information across our task allocation and workforce management platform.',
        sections: [
            {
                heading: '1. Overview & Demo Mode Notice',
                paragraphs: [
                    'Assignly.AI ("Assignly", "we", "our", or "us") is an AI-assisted task allocation and workforce management platform designed to help teams match tasks to the right people based on skills, availability, and workload.',
                    'Important Demo Notice: The current preview version of Assignly.AI operates in Demo Mode using client-side mock data stored locally in your browser. Please avoid entering sensitive personal, financial, or confidential production data while using this demo.',
                ],
            },
            {
                heading: '2. Information We Collect',
                paragraphs: [
                    'Depending on how you interact with Assignly.AI, we may collect or process the following categories of information:',
                ],
                bullets: [
                    'Account Information: Name, email address, role (e.g., Manager or Team Member), and authentication credentials when you create or test an account.',
                    'Workspace & Project Data: Project titles, task descriptions, priorities, deadlines, statuses, estimated effort, and comments.',
                    'Skills & Workload Profiles: Listed technical or soft skills, proficiency levels, active task counts, and availability percentages used for task matching.',
                    'Technical & Usage Data: Basic browser metadata, screen preferences, and navigation logs required to render the interface and maintain reliability.',
                ],
            },
            {
                heading: '3. How We Use Information',
                paragraphs: ['We use collected information solely to operate, improve, and support the platform:'],
                bullets: [
                    'Generate skill-based and workload-aware task assignment recommendations.',
                    'Display project progress, risk indicators, and team utilization dashboards.',
                    'Maintain workspace authentication, role-based visibility, and account preferences.',
                    'Respond to support inquiries, feedback, or privacy requests sent to our team.',
                ],
            },
            {
                heading: '4. AI Recommendations & Automated Processing',
                paragraphs: [
                    'Assignly.AI uses skill-matching and workload calculations to suggest suitable assignees for tasks. These recommendations are strictly decision-support tools.',
                    'Managers and authorized project leads always retain final authority to accept, override, or manually reassign any task. Assignly.AI does not make irreversible employment, compensation, or disciplinary decisions automatically.',
                ],
            },
            {
                heading: '5. Data Sharing & Third Parties',
                paragraphs: [
                    'We do not sell, rent, or trade your personal information to advertisers or third-party data brokers.',
                    'In a deployed production environment, information may be processed only by trusted infrastructure providers (such as cloud hosting, email delivery, or database services) operating under confidentiality obligations, or when required to comply with applicable law.',
                ],
            },
            {
                heading: '6. Data Retention & Storage Security',
                paragraphs: [
                    'In Demo Mode, session data remains in your browser until you clear your browser storage or reset the demo state. In production deployments, workspace data is retained only for as long as your account remains active or as required by legal obligations.',
                    'We apply sensible technical safeguards—including access controls, validation checks, and encrypted transport (HTTPS) in production—to protect data from unauthorized access or alteration.',
                ],
            },
            {
                heading: '7. Your Privacy Rights',
                paragraphs: ['You have the right to request:'],
                bullets: [
                    'Access to the personal or profile data associated with your account.',
                    'Correction of inaccurate or outdated profile details and skill listings.',
                    'Deletion of your account data where retention is not legally required.',
                    'Export of your workspace data in a structured, readable format.',
                ],
            },
            {
                heading: '8. Children’s Privacy',
                paragraphs: [
                    'Assignly.AI is intended for professional, educational, and organizational team collaboration. It is not directed toward children under the age of 16, and we do not knowingly collect personal information from children.',
                ],
            },
            {
                heading: '9. Updates & Contact Information',
                paragraphs: [
                    'We may revise this Privacy Policy as platform features evolve. Any updates will be reflected by the "Last updated" date at the top of this page.',
                    `If you have questions, feedback, or data requests regarding this policy, please contact us at ${DEMO_EMAIL}.`,
                ],
            },
        ],
    },

    terms: {
        title: 'Terms & Conditions',
        subtitle:
            'Please read these terms carefully before accessing or using the Assignly.AI platform and its task-allocation features.',
        sections: [
            {
                heading: '1. Acceptance of Terms',
                paragraphs: [
                    'By accessing, browsing, or using Assignly.AI, you agree to be bound by these Terms & Conditions and our Privacy Policy. If you do not agree with any part of these terms, please discontinue use of the platform.',
                ],
            },
            {
                heading: '2. Description of Service',
                paragraphs: [
                    'Assignly.AI provides software tools for project organization, skill profiling, workload visualization, and AI-assisted task assignment recommendations. Features may be updated, expanded, or refined as part of ongoing development.',
                ],
            },
            {
                heading: '3. Demo Environment & Availability',
                paragraphs: [
                    'This preview version runs in Demo Mode with client-side mock data for demonstration and evaluation purposes. We do not guarantee uninterrupted uptime, permanent storage of demo edits, or error-free operation in the preview environment.',
                ],
            },
            {
                heading: '4. User Accounts & Responsibilities',
                paragraphs: [
                    'When registering or accessing a workspace role, you agree to:',
                ],
                bullets: [
                    'Provide accurate and non-misleading account or team profile information.',
                    'Keep login credentials secure and avoid sharing access with unauthorized individuals.',
                    'Ensure that you have permission to enter any team member details or project files into a workspace.',
                ],
            },
            {
                heading: '5. AI Outputs & Human Oversight',
                paragraphs: [
                    'AI-generated task recommendations, effort estimates, and risk indicators are provided for informational assistance only. Users and project managers remain solely responsible for verifying assignment decisions, project deadlines, and final deliverables.',
                ],
            },
            {
                heading: '6. Acceptable Use & Prohibited Activities',
                paragraphs: ['You agree not to misuse Assignly.AI or attempt to:'],
                bullets: [
                    'Gain unauthorized access to other users’ accounts, APIs, or underlying infrastructure.',
                    'Upload malicious code, spam, defamatory content, or unlawful material.',
                    'Reverse engineer, scrape, disrupt, or overload the application services.',
                    'Use the platform to harass, unfairly surveil, or discriminate against team members.',
                ],
            },
            {
                heading: '7. Intellectual Property',
                paragraphs: [
                    'All platform branding, logo assets, user interface designs, source code, and documentation belonging to Assignly.AI remain the intellectual property of the Assignly.AI project team.',
                    'You retain ownership of any project descriptions, task notes, or original content that you submit to your workspace.',
                ],
            },
            {
                heading: '8. Termination & Suspension',
                paragraphs: [
                    'We reserve the right to suspend or terminate access to any account that violates these Terms & Conditions, compromises platform security, or interferes with other users’ experience.',
                ],
            },
            {
                heading: '9. Disclaimer & Limitation of Liability',
                paragraphs: [
                    'Assignly.AI is provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied. To the maximum extent permitted by applicable law, Assignly.AI and its contributors shall not be liable for any indirect, incidental, or consequential damages arising from your use of the platform, including missed deadlines or reliance on suggested task assignments.',
                ],
            },
            {
                heading: '10. Changes to Terms & Contact',
                paragraphs: [
                    'We may update these Terms & Conditions periodically. Continued use of the platform after changes are posted constitutes acceptance of the revised terms.',
                    `For legal inquiries or clarifications regarding these terms, reach out to us at ${DEMO_EMAIL}.`,
                ],
            },
        ],
    },

    cookies: {
        title: 'Cookie Policy',
        subtitle:
            'Details on how Assignly.AI uses cookies, browser local storage, and related technologies to deliver a smooth experience.',
        sections: [
            {
                heading: '1. What Are Cookies & Local Storage?',
                paragraphs: [
                    'Cookies are small text files saved on your device when you visit a website. Modern web applications also use browser local storage and session storage to remember interface preferences and maintain application state without sending extra data over the network.',
                ],
            },
            {
                heading: '2. How Assignly.AI Uses Storage',
                paragraphs: [
                    'In Demo Mode, Assignly.AI relies primarily on browser-based local state and minimal essential storage rather than invasive advertising cookies. We do not deploy third-party ad-tracking pixels or cross-site behavioral trackers.',
                ],
                table: {
                    headers: ['Category', 'Purpose', 'Duration', 'Required'],
                    rows: [
                        ['Strictly Necessary', 'Core routing, UI state, and session authentication handling.', 'Session / Browser', 'Yes'],
                        ['Preferences', 'Remembers selected view filters, role preview, or sidebar state.', 'Until cleared', 'No'],
                        ['Demo Workspace Data', 'Stores sample projects, tasks, and edits made in Demo Mode.', 'Until reset/cleared', 'Demo only'],
                        ['Analytics', 'Aggregated performance metrics (disabled in current Demo Mode).', 'N/A', 'No'],
                    ],
                },
            },
            {
                heading: '3. External Resources',
                paragraphs: [
                    'Certain visual assets such as web icon fonts (for example, Material Symbols) or typography may be loaded from external content delivery networks (CDNs). These providers may receive standard request headers such as your IP address strictly to deliver the requested font or stylesheet.',
                ],
            },
            {
                heading: '4. Managing or Clearing Cookies & Storage',
                paragraphs: [
                    'You can control, block, or delete cookies and local storage at any time through your browser settings (typically under Privacy & Security → Site Data).',
                ],
                bullets: [
                    'Clearing site data will reset any changes you made in Demo Mode back to the default sample dataset.',
                    'Blocking strictly necessary storage may prevent login previews or dashboard views from persisting properly.',
                ],
            },
            {
                heading: '5. Updates & Contact',
                paragraphs: [
                    'If new analytics or authentication cookies are introduced in future production releases, this Cookie Policy and the consent controls will be updated accordingly.',
                    `If you have questions about our cookie or storage practices, contact us at ${DEMO_EMAIL}.`,
                ],
            },
        ],
    },

    refund: {
        title: 'Refund & Billing Policy',
        subtitle:
            'Transparent guidelines covering subscription plans, cancellations, trials, and refund eligibility for Assignly.AI.',
        sections: [
            {
                heading: '1. Current Demo Billing Notice',
                paragraphs: [
                    'Assignly.AI is currently available in Demo Mode for evaluation and demonstration. No credit card is required, and no real payments or recurring charges are processed through this demo website.',
                    'The policies below outline the standard billing and refund framework intended for paid commercial plans listed on the Pricing page once production billing is active.',
                ],
            },
            {
                heading: '2. Subscription Plans & Billing Cycles',
                paragraphs: [
                    'Paid workspace plans are billed in advance on either a monthly or annual basis, depending on the option selected during checkout. All pricing is displayed prior to confirmation, excluding any applicable local taxes or payment-processor fees.',
                ],
            },
            {
                heading: '3. Free Evaluation & Trials',
                paragraphs: [
                    'Teams can evaluate Assignly.AI through the free tier or designated trial period before committing to a paid subscription. Upgrading to a paid plan only occurs when explicitly confirmed by a workspace administrator.',
                ],
            },
            {
                heading: '4. Cancellation Policy',
                paragraphs: [
                    'Workspace administrators may cancel a subscription at any time before the next renewal date. Upon cancellation, your plan remains active until the end of the current paid billing period, after which the account automatically downgrades without further charges.',
                ],
            },
            {
                heading: '5. Refund Eligibility',
                paragraphs: ['Refund requests are evaluated fairly under the following terms:'],
                bullets: [
                    'Initial Purchase Window: First-time paid subscriptions are eligible for a full refund if requested within 14 calendar days of the initial payment.',
                    'Duplicate or Billing Errors: Any accidental duplicate charge or system billing error will be refunded in full upon verification.',
                    'Annual Plans: Annual plan cancellations requested after the 14-day window may be reviewed for a prorated credit on unused full months, where applicable.',
                ],
            },
            {
                heading: '6. Non-Refundable Items',
                paragraphs: ['Refunds generally do not apply to:'],
                bullets: [
                    'Partial unused days within an active monthly billing cycle after the 14-day initial window.',
                    'Custom onboarding, bespoke integrations, or one-time setup services once delivered.',
                    'Accounts suspended due to violations of our Terms & Conditions.',
                ],
            },
            {
                heading: '7. How to Request a Refund',
                paragraphs: [
                    `To request a refund or resolve a billing question, email ${DEMO_EMAIL} with your account email, workspace name, invoice date/reference, and a brief reason for the request.`,
                    'Approved refunds are processed back to the original payment method within 5 to 7 business days, depending on your bank or card issuer.',
                ],
            },
        ],
    },

    security: {
        title: 'Security & AI Policy',
        subtitle:
            'Our approach to protecting workspace data, practicing responsible AI task allocation, and maintaining ethical workplace standards.',
        sections: [
            {
                heading: '1. Security Architecture Overview',
                paragraphs: [
                    'Assignly.AI is designed with security-by-design principles tailored for collaborative task-management teams. Because the current release runs in Demo Mode with client-side mock data, no sensitive organizational databases are stored on remote servers.',
                ],
            },
            {
                heading: '2. Planned Production Security Controls',
                paragraphs: ['For live backend deployments, Assignly.AI follows standard web application security practices:'],
                bullets: [
                    'Transport Security: All client-to-server traffic protected via HTTPS/TLS encryption.',
                    'Authentication & Hashing: Salted password hashing, secure session tokens, and strict logout invalidation.',
                    'Role-Based Access Control (RBAC): Clear separation between Manager/Admin controls and Team Member views.',
                    'Input Validation & Protection: Server-side validation to prevent injection, XSS, and malformed task payloads.',
                ],
            },
            {
                heading: '3. Responsible AI & Fairness Principles',
                paragraphs: [
                    'Assignly.AI’s matching engine focuses strictly on work-relevant factors—skills, proficiency, current workload percentage, and task priority—rather than sensitive personal characteristics.',
                ],
                bullets: [
                    'Transparency: Recommendations include clear skill-match and workload reasoning so managers understand why a person was suggested.',
                    'Human-in-the-Loop: Managers always review and approve assignments before finalizing them.',
                    'No Invasive Surveillance: Assignly.AI does not perform keystroke logging, webcam monitoring, or covert employee tracking.',
                    'Burnout Prevention: Workload indicators highlight overloaded team members (>80%) to encourage balanced distribution.',
                ],
            },
            {
                heading: '4. User Security Responsibilities',
                paragraphs: [
                    'Users contribute to workspace security by using strong, unique passwords, reviewing assigned role permissions regularly, logging out on shared devices, and never entering sensitive credentials (such as API keys or banking numbers) inside task descriptions.',
                ],
            },
            {
                heading: '5. Reporting Vulnerabilities & Concerns',
                paragraphs: [
                    `If you discover a potential security issue, unexpected AI recommendation bias, or policy concern, please notify us responsibly at ${DEMO_EMAIL} with steps to reproduce the issue.`,
                    'We review all reports promptly and aim to acknowledge incoming messages within 2 business days.',
                ],
            },
        ],
    },
};

export default function LegalPage({ type = 'privacy' }) {
    const doc = LEGAL_CONTENT[type] || LEGAL_CONTENT.privacy;

    useEffect(() => {
        document.title = `${doc.title} — Assignly`;
        window.scrollTo(0, 0);
    }, [doc.title, type]);

    return (
        <div className="legal-shell">
            <style>{`
        .legal-shell {
          background: #F8FAFC;
          color: var(--text-primary, #0F172A);
        }
        .legal-main {
          width: 100%;
          max-width: 1160px;
          margin: 0 auto;
          padding: 40px 24px 72px;
          box-sizing: border-box;
        }
        .legal-back {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 500;
          color: var(--text-secondary, #475569);
          text-decoration: none;
          margin-bottom: 20px;
        }
        .legal-back:hover {
          color: var(--primary, #2563EB);
        }
        .legal-header {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 32px;
          margin-bottom: 24px;
        }
        .legal-eyebrow {
          display: inline-block;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--primary, #2563EB);
          margin-bottom: 10px;
        }
        .legal-title {
          font-size: 32px;
          line-height: 1.2;
          font-weight: 700;
          color: var(--text-primary, #0F172A);
          margin: 0 0 10px;
          letter-spacing: -0.02em;
        }
        .legal-subtitle {
          font-size: 15px;
          line-height: 1.6;
          color: var(--text-secondary, #475569);
          margin: 0 0 16px;
          max-width: 720px;
        }
        .legal-meta {
          font-size: 13px;
          color: var(--text-muted, #64748B);
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          padding-top: 14px;
          border-top: 1px solid #F1F5F9;
        }
        .legal-meta a {
          color: var(--primary, #2563EB);
          text-decoration: none;
          font-weight: 500;
        }
        .legal-meta a:hover {
          text-decoration: underline;
        }
        .legal-layout {
          display: grid;
          grid-template-columns: 240px 1fr;
          gap: 24px;
          align-items: start;
        }
        .legal-sidebar {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 12px;
          position: sticky;
          top: 84px;
        }
        .legal-sidebar-title {
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-muted, #64748B);
          padding: 8px 10px 6px;
        }
        .legal-nav-link {
          display: block;
          padding: 9px 10px;
          border-radius: 6px;
          font-size: 13.5px;
          font-weight: 500;
          color: var(--text-secondary, #475569);
          text-decoration: none;
          margin-bottom: 2px;
        }
        .legal-nav-link:hover {
          background: #F1F5F9;
          color: var(--text-primary, #0F172A);
        }
        .legal-nav-link.active {
          background: #EFF6FF;
          color: var(--primary, #2563EB);
          font-weight: 600;
        }
        .legal-card {
          background: #FFFFFF;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 32px;
        }
        .legal-section {
          padding-bottom: 24px;
          margin-bottom: 24px;
          border-bottom: 1px solid #F1F5F9;
        }
        .legal-section:last-child {
          padding-bottom: 0;
          margin-bottom: 0;
          border-bottom: none;
        }
        .legal-section h2 {
          font-size: 18px;
          font-weight: 650;
          color: var(--text-primary, #0F172A);
          margin: 0 0 10px;
          letter-spacing: -0.01em;
        }
        .legal-section p {
          font-size: 14.5px;
          line-height: 1.7;
          color: var(--text-secondary, #475569);
          margin: 0 0 10px;
        }
        .legal-section p:last-child {
          margin-bottom: 0;
        }
        .legal-section ul {
          margin: 8px 0 0;
          padding-left: 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .legal-section li {
          font-size: 14.5px;
          line-height: 1.6;
          color: var(--text-secondary, #475569);
        }
        .legal-table-wrap {
          overflow-x: auto;
          margin-top: 14px;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
        }
        .legal-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13.5px;
          text-align: left;
        }
        .legal-table th {
          background: #F8FAFC;
          color: var(--text-primary, #0F172A);
          font-weight: 600;
          padding: 11px 14px;
          border-bottom: 1px solid #E2E8F0;
        }
        .legal-table td {
          color: var(--text-secondary, #475569);
          padding: 11px 14px;
          border-bottom: 1px solid #F1F5F9;
          vertical-align: top;
        }
        .legal-table tr:last-child td {
          border-bottom: none;
        }
        .legal-contact-box {
          margin-top: 28px;
          padding: 18px 20px;
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        @media (max-width: 860px) {
          .legal-layout {
            grid-template-columns: 1fr;
          }
          .legal-sidebar {
            position: static;
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            align-items: center;
          }
          .legal-sidebar-title {
            width: 100%;
            padding: 4px 6px 2px;
          }
          .legal-nav-link {
            margin-bottom: 0;
            padding: 7px 11px;
            font-size: 13px;
          }
          .legal-header,
          .legal-card {
            padding: 22px;
          }
          .legal-title {
            font-size: 26px;
          }
        }
      `}</style>

            <main className="legal-main">
                <Link to="/" className="legal-back">
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
                    Back to Home
                </Link>

                <div className="legal-header">
                    <span className="legal-eyebrow">Legal &amp; Policies</span>
                    <h1 className="legal-title">{doc.title}</h1>
                    <p className="legal-subtitle">{doc.subtitle}</p>
                    <div className="legal-meta">
                        <span>Last updated: <strong>{LAST_UPDATED}</strong></span>
                        <span>Contact: <a href={`mailto:${DEMO_EMAIL}`}>{DEMO_EMAIL}</a></span>
                    </div>
                </div>

                <div className="legal-layout">
                    <aside className="legal-sidebar" aria-label="Legal navigation">
                        <div className="legal-sidebar-title">Policies</div>
                        {LEGAL_NAV.map(item => (
                            <Link
                                key={item.key}
                                to={item.path}
                                className={`legal-nav-link ${type === item.key ? 'active' : ''}`}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </aside>

                    <article className="legal-card">
                        {doc.sections.map(section => (
                            <section key={section.heading} className="legal-section">
                                <h2>{section.heading}</h2>
                                {section.paragraphs?.map((p, idx) => (
                                    <p key={idx}>{p}</p>
                                ))}
                                {section.bullets && (
                                    <ul>
                                        {section.bullets.map((b, idx) => (
                                            <li key={idx}>{b}</li>
                                        ))}
                                    </ul>
                                )}
                                {section.table && (
                                    <div className="legal-table-wrap">
                                        <table className="legal-table">
                                            <thead>
                                                <tr>
                                                    {section.table.headers.map(h => (
                                                        <th key={h}>{h}</th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {section.table.rows.map((row, rIdx) => (
                                                    <tr key={rIdx}>
                                                        {row.map((cell, cIdx) => (
                                                            <td key={cIdx}>{cell}</td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        ))}

                        <div className="legal-contact-box">
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary, #0F172A)' }}>
                                    Questions about this policy?
                                </div>
                                <div style={{ fontSize: 13, color: 'var(--text-secondary, #475569)', marginTop: 2 }}>
                                    Reach out anytime and our team will get back to you.
                                </div>
                            </div>
                            <a
                                href={`mailto:${DEMO_EMAIL}`}
                                className="btn btn-secondary btn-sm"
                                style={{ textDecoration: 'none' }}
                            >
                                {DEMO_EMAIL}
                            </a>
                        </div>
                    </article>
                </div>
            </main>
        </div>
    );
}