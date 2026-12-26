import json
import re
from sqlalchemy import text

from auth import hash_password
from database import SessionLocal


def skill_slug(name: str) -> str:
    s = name.lower().replace("c#", "c-sharp").replace(".net", "dotnet").replace("ci/cd", "ci-cd")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return f"sk-{s}"


SKILL_CATEGORIES = [
    ("cat-1", "Frontend Development", ["React", "JavaScript", "TypeScript", "CSS", "Vue.js", "Angular", "D3.js"]),
    ("cat-2", "Backend & APIs", ["Node.js", "Python", "REST API", "GraphQL", "PostgreSQL", "MongoDB", "Redis"]),
    ("cat-3", "Design & UX", ["UI/UX Design", "Figma"]),
    ("cat-4", "Cloud & DevOps", ["AWS", "Docker", "Kubernetes", "CI/CD", "DevOps", "Cloud Computing"]),
    ("cat-5", "Data & QA", ["Machine Learning", "Data Analysis", "SQL", "Testing"]),
    ("cat-6", "Management", ["Agile", "Scrum", "Git"]),
]

ALL_SKILLS = [
    "React", "Node.js", "Python", "JavaScript", "TypeScript", "Vue.js", "Angular",
    "MongoDB", "PostgreSQL", "AWS", "Docker", "Kubernetes", "GraphQL", "REST API",
    "Machine Learning", "Data Analysis", "UI/UX Design", "Figma", "D3.js",
    "CSS", "SQL", "NoSQL", "Redis", "Elasticsearch", "Firebase",
    "Java", "C#", ".NET", "PHP", "Ruby", "Go", "Rust",
    "Git", "CI/CD", "Testing", "Agile", "Scrum", "DevOps", "Cloud Computing",
]

# Default demo password for all seeded logins: demo123
DEMO_PW_HASH = hash_password("demo123")

USERS = [
    ("u1", "Alex Rivera", "manager@assignly.ai", "alex.rivera", "manager", "Dept Manager", "Engineering", "/avatars/manager.jpg", "+1 555-0101", "active", "2022-03-15"),
    ("u2", "Zara Malik", "teamlead@assignly.ai", "zara.malik", "teamLead", "Team Lead", "Engineering", "/avatars/zara.jpg", "+1 555-0102", "active", "2022-06-10"),
    ("u3", "Ahmed Khan", "employee@assignly.ai", "ahmed.khan", "employee", "Senior Frontend Engineer", "Engineering", "/avatars/ahmed.jpg", "+1 555-0103", "active", "2022-09-01"),
    ("u4", "Hira Siddiqui", "admin@assignly.ai", "hira.siddiqui", "admin", "System Administrator", "Operations", "/avatars/sara.jpg", "+1 555-0104", "active", "2022-01-10"),
    ("u5", "Sara Chen", "sara@assignly.ai", "sara.chen", "employee", "Full Stack Engineer", "Engineering", "/avatars/sara.jpg", "+1 555-0105", "active", "2023-01-12"),
    ("u6", "Ali Hassan", "ali@assignly.ai", "ali.hassan", "employee", "Backend Engineer", "Engineering", "/avatars/ali.jpg", "+1 555-0106", "active", "2023-03-20"),
    ("u7", "Usman Tariq", "usman@assignly.ai", "usman.tariq", "employee", "Data Scientist", "Engineering", "/avatars/usman.jpg", "+1 555-0107", "active", "2023-05-08"),
    ("u8", "Omar Farooq", "omar@assignly.ai", "omar.farooq", "employee", "QA Engineer", "QA", "/avatars/omar.jpg", "+1 555-0108", "active", "2023-02-14"),
    ("u9", "Fatima Noor", "fatima@assignly.ai", "fatima.noor", "employee", "UI/UX Designer", "Design", "/avatars/fatima.jpg", "+1 555-0109", "active", "2023-04-03"),
    ("u10", "Bilal Siddiqui", "bilal@assignly.ai", "bilal.siddiqui", "teamLead", "DevOps Engineer", "Engineering", "/avatars/bilal.jpg", "+1 555-0110", "active", "2022-11-11"),
]

TEAMS = [
    ("t1", "Frontend Team", "Engineering", "e5", 3, 12, ["e1", "e2", "e3", "e5"]),
    ("t2", "Platform Team", "Engineering", "e8", 2, 8, ["e4", "e6", "e8"]),
    ("t3", "Design Team", "Design", "e7", 2, 6, ["e7"]),
]

EMPLOYEES = [
    {
        "id": "e1", "user_id": "u3", "team_id": "t1", "workload": 45, "capacity": 40,
        "active": 6, "completed": 24, "quality": 92, "timeliness": 88, "reliability": 90,
        "overall": 90, "rating": 4.7, "availability": 90, "exp": 4, "similar": 3,
        "lead": 72, "status": "available",
        "skills": [("React", 95), ("JavaScript", 92), ("D3.js", 88), ("TypeScript", 85), ("Node.js", 70), ("CSS", 90)],
    },
    {
        "id": "e2", "user_id": "u5", "team_id": "t1", "workload": 78, "capacity": 40,
        "active": 8, "completed": 31, "quality": 94, "timeliness": 91, "reliability": 93,
        "overall": 93, "rating": 4.8, "availability": 55, "exp": 5, "similar": 4,
        "lead": 80, "status": "busy",
        "skills": [("React", 90), ("Node.js", 92), ("Python", 85), ("MongoDB", 88), ("GraphQL", 80), ("Docker", 75)],
    },
    {
        "id": "e3", "user_id": "u6", "team_id": "t1", "workload": 35, "capacity": 40,
        "active": 4, "completed": 19, "quality": 86, "timeliness": 82, "reliability": 88,
        "overall": 85, "rating": 4.3, "availability": 85, "exp": 3, "similar": 1,
        "lead": 55, "status": "available",
        "skills": [("Node.js", 95), ("Python", 90), ("PostgreSQL", 88), ("AWS", 82), ("Docker", 85), ("REST API", 92)],
    },
    {
        "id": "e4", "user_id": "u7", "team_id": "t2", "workload": 60, "capacity": 40,
        "active": 5, "completed": 15, "quality": 90, "timeliness": 85, "reliability": 87,
        "overall": 87, "rating": 4.4, "availability": 70, "exp": 3, "similar": 2,
        "lead": 60, "status": "available",
        "skills": [("Python", 95), ("Machine Learning", 92), ("Data Analysis", 90), ("SQL", 85), ("D3.js", 70), ("React", 60)],
    },
    {
        "id": "e5", "user_id": "u2", "team_id": "t1", "workload": 55, "capacity": 40,
        "active": 3, "completed": 28, "quality": 91, "timeliness": 89, "reliability": 92,
        "overall": 91, "rating": 4.6, "availability": 65, "exp": 6, "similar": 5,
        "lead": 92, "status": "available",
        "skills": [("React", 88), ("Node.js", 85), ("Agile", 95), ("Scrum", 92), ("TypeScript", 80), ("AWS", 75)],
    },
    {
        "id": "e6", "user_id": "u8", "team_id": "t2", "workload": 40, "capacity": 40,
        "active": 4, "completed": 22, "quality": 93, "timeliness": 90, "reliability": 91,
        "overall": 91, "rating": 4.5, "availability": 80, "exp": 4, "similar": 3,
        "lead": 65, "status": "available",
        "skills": [("Testing", 95), ("JavaScript", 80), ("Python", 75), ("CI/CD", 85), ("Agile", 80), ("DevOps", 70)],
    },
    {
        "id": "e7", "user_id": "u9", "team_id": "t3", "workload": 50, "capacity": 40,
        "active": 5, "completed": 20, "quality": 95, "timeliness": 88, "reliability": 90,
        "overall": 91, "rating": 4.7, "availability": 75, "exp": 4, "similar": 2,
        "lead": 70, "status": "available",
        "skills": [("UI/UX Design", 96), ("Figma", 95), ("CSS", 88), ("React", 65), ("D3.js", 50), ("JavaScript", 60)],
    },
    {
        "id": "e8", "user_id": "u10", "team_id": "t2", "workload": 70, "capacity": 40,
        "active": 6, "completed": 18, "quality": 89, "timeliness": 84, "reliability": 86,
        "overall": 86, "rating": 4.3, "availability": 50, "exp": 5, "similar": 4,
        "lead": 68, "status": "busy",
        "skills": [("AWS", 95), ("Docker", 93), ("Kubernetes", 90), ("CI/CD", 92), ("Python", 78), ("DevOps", 95)],
    },
]

TASKS = [
    {
        "id": "task-1", "title": "Build Analytics Dashboard",
        "description": "Create a comprehensive analytics dashboard with interactive charts, data visualizations, and real-time metrics tracking for the management team.",
        "department": "Engineering", "skills": ["React", "D3.js", "TypeScript", "REST API"],
        "priority": "High", "deadline": "2027-01-22", "hours": 40, "type": "Individual",
        "status": "To Do", "assigned": None, "progress": 0, "risk": "Medium",
        "created_at": "2026-12-24T09:00:00Z", "worked_ms": 0,
        "subtasks": [
            ("st-1", "Design chart components", False),
            ("st-2", "Implement data fetching layer", False),
            ("st-3", "Build metric cards", False),
            ("st-4", "Create filter system", False),
        ],
        "activity": [("act-t1-1", "u1", "u1", "created", "Task created by Alex Rivera", "2026-12-24T09:00:00Z")],
    },
    {
        "id": "task-2", "title": "Implement OAuth2 Flow",
        "description": "Integrate Google and GitHub sign-in options for the customer portal with proper security measures.",
        "department": "Engineering", "skills": ["Node.js", "REST API", "JavaScript"],
        "priority": "High", "deadline": "2027-01-02", "hours": 24, "type": "Individual",
        "status": "In Progress", "assigned": "e1", "progress": 65, "risk": "High",
        "ai_auto": True, "ai_rec": "e1",
        "created_at": "2026-12-16T08:00:00Z", "assigned_at": "2026-12-16T09:00:00Z", "started_at": "2026-12-16T10:00:00Z",
        "worked_ms": 46800000,
        "subtasks": [
            ("st-5", "Setup OAuth providers", True),
            ("st-6", "Implement Google auth", True),
            ("st-7", "Implement GitHub auth", True),
            ("st-8", "Token management", True),
            ("st-9", "Session handling", False),
            ("st-10", "Security audit", False),
        ],
        "comments": [
            ("c1", "u1", "comment", "Please prioritize Google auth first.", "2026-12-17T10:00:00Z"),
            ("c2", "u3", "comment", "Google auth flow is working. Starting GitHub next.", "2026-12-19T14:30:00Z"),
        ],
        "activity": [
            ("act-t2-1", "u1", "u1", "created", "Task created", "2026-12-16T08:00:00Z"),
            ("act-t2-2", None, "ai", "assigned", "AI assigned to Ahmed Khan", "2026-12-16T09:00:00Z"),
            ("act-t2-3", "u3", "e1", "started", "Ahmed Khan started working", "2026-12-16T10:00:00Z"),
        ],
    },
    {
        "id": "task-3", "title": "Migrate Legacy Database",
        "description": "Transfer all user historical data to the new AWS RDS instance before the weekend maintenance window.",
        "department": "Engineering", "skills": ["PostgreSQL", "AWS", "Python"],
        "priority": "High", "deadline": "2026-12-30", "hours": 32, "type": "Individual",
        "status": "To Do", "assigned": None, "progress": 0, "risk": "Low",
        "created_at": "2026-12-23T09:00:00Z", "worked_ms": 0,
        "activity": [("act-t3-1", "u1", "u1", "created", "Task created", "2026-12-23T09:00:00Z")],
    },
    {
        "id": "task-4", "title": "Design System Audit",
        "description": "Check all current Figma components against the implemented React components and document discrepancies.",
        "department": "Design", "skills": ["UI/UX Design", "Figma", "React"],
        "priority": "Medium", "deadline": "2027-01-05", "hours": 16, "type": "Individual",
        "status": "Assigned", "assigned": "e7", "progress": 0, "risk": "Low",
        "ai_auto": True, "ai_rec": "e7",
        "created_at": "2026-12-21T09:00:00Z", "assigned_at": "2026-12-21T10:00:00Z", "worked_ms": 0,
        "activity": [
            ("act-t4-1", "u1", "u1", "created", "Task created", "2026-12-21T09:00:00Z"),
            ("act-t4-2", None, "ai", "assigned", "AI assigned to Fatima Noor", "2026-12-21T10:00:00Z"),
        ],
    },
    {
        "id": "task-5", "title": "Refactor Payment Gateway",
        "description": "Clean up technical debt in the Stripe integration module and improve error handling.",
        "department": "Engineering", "skills": ["Node.js", "REST API", "JavaScript"],
        "priority": "Medium", "deadline": "2027-01-08", "hours": 20, "type": "Individual",
        "status": "In Progress", "assigned": "e3", "progress": 30, "risk": "Low",
        "ai_auto": True, "ai_rec": "e3",
        "created_at": "2026-12-18T09:00:00Z", "assigned_at": "2026-12-18T10:00:00Z", "started_at": "2026-12-18T14:00:00Z",
        "worked_ms": 21600000,
        "activity": [
            ("act-t5-1", "u1", "u1", "created", "Task created", "2026-12-18T09:00:00Z"),
            ("act-t5-2", None, "ai", "assigned", "Assigned to Ali Hassan", "2026-12-18T10:00:00Z"),
            ("act-t5-3", "u6", "e3", "started", "Ali started working", "2026-12-18T14:00:00Z"),
        ],
    },
    {
        "id": "task-6", "title": "Q4 Marketing Copy",
        "description": "Final review of the landing page copy for the winter campaign with SEO optimization.",
        "department": "Marketing", "skills": ["UI/UX Design", "Figma"],
        "priority": "High", "deadline": "2026-12-31", "hours": 12, "type": "Individual",
        "status": "Under Review", "assigned": "e7", "progress": 90, "risk": "Low",
        "ai_auto": True, "ai_rec": "e7",
        "created_at": "2026-12-14T09:00:00Z", "assigned_at": "2026-12-14T10:00:00Z",
        "started_at": "2026-12-14T14:00:00Z", "submitted_at": "2026-12-23T16:00:00Z",
        "worked_ms": 36000000,
        "activity": [
            ("act-t6-1", "u1", "u1", "created", "Task created", "2026-12-14T09:00:00Z"),
            ("act-t6-2", None, "ai", "assigned", "Assigned to Fatima Noor", "2026-12-14T10:00:00Z"),
            ("act-t6-3", "u9", "e7", "started", "Fatima started working", "2026-12-14T14:00:00Z"),
            ("act-t6-4", "u9", "e7", "submitted", "Submitted for review", "2026-12-23T16:00:00Z"),
        ],
    },
    {
        "id": "task-7", "title": "Build Login API",
        "description": "Create a secure login endpoint with JWT tokens, rate limiting, and session management.",
        "department": "Engineering", "skills": ["Node.js", "REST API", "PostgreSQL"],
        "priority": "High", "deadline": "2026-12-28", "hours": 16, "type": "Individual",
        "status": "In Progress", "assigned": "e1", "progress": 65, "risk": "High",
        "ai_auto": True, "ai_rec": "e1",
        "created_at": "2026-12-12T09:00:00Z", "assigned_at": "2026-12-12T10:00:00Z", "started_at": "2026-12-12T11:00:00Z",
        "worked_ms": 37800000,
        "activity": [
            ("act-t7-1", "u1", "u1", "created", "Task created", "2026-12-12T09:00:00Z"),
            ("act-t7-2", None, "ai", "assigned", "Assigned to Ahmed Khan", "2026-12-12T10:00:00Z"),
            ("act-t7-3", "u3", "e1", "started", "Ahmed started working", "2026-12-12T11:00:00Z"),
        ],
    },
    {
        "id": "task-8", "title": "Design System Tokens",
        "description": "Define and implement the core design system tokens including colors, typography, spacing, and elevation.",
        "department": "Design", "skills": ["UI/UX Design", "CSS", "React"],
        "priority": "Medium", "deadline": "2027-01-04", "hours": 12, "type": "Individual",
        "status": "In Progress", "assigned": "e1", "progress": 80, "risk": "Low",
        "ai_auto": True, "ai_rec": "e1",
        "created_at": "2026-12-17T09:00:00Z", "assigned_at": "2026-12-17T10:00:00Z", "started_at": "2026-12-17T14:00:00Z",
        "worked_ms": 32400000,
    },
    {
        "id": "task-9", "title": "API Documentation",
        "description": "Review and update endpoint descriptions for the v2.4 release.",
        "department": "Engineering", "skills": ["REST API", "JavaScript"],
        "priority": "Low", "deadline": "2027-01-10", "hours": 8, "type": "Individual",
        "status": "In Progress", "assigned": "e1", "progress": 20, "risk": "Low",
        "ai_auto": True, "ai_rec": "e1",
        "created_at": "2026-12-20T09:00:00Z", "assigned_at": "2026-12-20T10:00:00Z", "started_at": "2026-12-20T14:00:00Z",
        "worked_ms": 5400000,
    },
    {
        "id": "task-10", "title": "Client Meeting Prep",
        "description": "Prepare presentation and demo materials for the quarterly client review meeting.",
        "department": "Operations", "skills": ["Agile", "Scrum"],
        "priority": "Medium", "deadline": "2027-01-06", "hours": 6, "type": "Individual",
        "status": "In Progress", "assigned": "e1", "progress": 45, "risk": "Medium",
        "ai_auto": True, "ai_rec": "e1",
        "created_at": "2026-12-22T09:00:00Z", "assigned_at": "2026-12-22T10:00:00Z", "started_at": "2026-12-22T14:00:00Z",
        "worked_ms": 9000000,
    },
    {
        "id": "task-11", "title": "Update API Documentation",
        "description": "Review and update endpoint descriptions for the v2.4 release.",
        "department": "Engineering", "skills": ["REST API"],
        "priority": "Low", "deadline": "2027-01-14", "hours": 6, "type": "Individual",
        "status": "To Do", "assigned": None, "progress": 0, "risk": "Low",
        "created_at": "2026-12-24T09:00:00Z", "worked_ms": 0,
    },
    {
        "id": "task-12", "title": "E-Commerce Platform",
        "description": "Build a complete e-commerce platform with frontend, backend, UI/UX design, and QA testing.",
        "department": "Engineering", "skills": ["React", "Node.js", "UI/UX Design", "Testing"],
        "priority": "High", "deadline": "2027-02-15", "hours": 160, "type": "Team",
        "status": "In Progress", "assigned": None, "assigned_team_id": "t1", "team_lead_id": "e5",
        "progress": 35, "risk": "Medium",
        "created_at": "2026-11-20T09:00:00Z", "assigned_at": "2026-11-20T12:00:00Z", "started_at": "2026-11-21T09:00:00Z",
        "worked_ms": 180000000,
        "team_members": [
            ("e1", "Frontend", 40),
            ("e3", "Backend", 35),
            ("e7", "UI/UX", 50),
            ("e6", "Testing", 15),
        ],
        "activity": [
            ("act-t12-1", "u1", "u1", "created", "Task created", "2026-11-20T09:00:00Z"),
            ("act-t12-2", "u1", "u1", "team_assigned", "Team assigned with Zara as lead", "2026-11-20T12:00:00Z"),
            ("act-t12-3", "u2", "e5", "started", "Team started working", "2026-11-21T09:00:00Z"),
        ],
    },
    {
        "id": "task-13", "title": "Setup Auth Provider",
        "description": "Configure and deploy the authentication provider service.",
        "department": "Engineering", "skills": ["AWS", "Node.js"],
        "priority": "Medium", "deadline": "2026-12-22", "hours": 12, "type": "Individual",
        "status": "Completed", "assigned": "e1", "progress": 100, "risk": "Low",
        "ai_auto": True, "ai_rec": "e1",
        "created_at": "2026-12-05T09:00:00Z", "assigned_at": "2026-12-05T10:00:00Z",
        "started_at": "2026-12-05T14:00:00Z", "submitted_at": "2026-12-20T10:00:00Z",
        "reviewed_at": "2026-12-20T14:00:00Z", "completed_at": "2026-12-20T14:00:00Z",
        "worked_ms": 39600000,
        "feedback": (4.5, 4.0, 11.0, "Well implemented, good code quality."),
        "activity": [
            ("act-t13-1", "u1", "u1", "created", "Task created", "2026-12-05T09:00:00Z"),
            ("act-t13-2", None, "ai", "assigned", "Assigned to Ahmed Khan", "2026-12-05T10:00:00Z"),
            ("act-t13-3", "u3", "e1", "started", "Started working", "2026-12-05T14:00:00Z"),
            ("act-t13-4", "u3", "e1", "submitted", "Submitted for review", "2026-12-20T10:00:00Z"),
            ("act-t13-5", "u1", "u1", "approved", "Task approved and completed", "2026-12-20T14:00:00Z"),
        ],
    },
    {
        "id": "task-14", "title": "Cloud Deployment Module",
        "description": "Build the cloud infrastructure deployment module with auto-scaling.",
        "department": "Engineering", "skills": ["AWS", "Docker", "Kubernetes", "DevOps"],
        "priority": "High", "deadline": "2027-01-20", "hours": 48, "type": "Individual",
        "status": "In Progress", "assigned": "e8", "progress": 25, "risk": "Medium",
        "ai_auto": True, "ai_rec": "e8",
        "created_at": "2026-12-10T09:00:00Z", "assigned_at": "2026-12-10T10:00:00Z", "started_at": "2026-12-11T09:00:00Z",
        "worked_ms": 43200000,
    },
    {
        "id": "task-15", "title": "Submit Dashboard UI",
        "description": "Complete the dashboard UI implementation with all interactive components.",
        "department": "Engineering", "skills": ["React", "CSS", "TypeScript"],
        "priority": "High", "deadline": "2026-12-27", "hours": 20, "type": "Individual",
        "status": "In Progress", "assigned": "e1", "progress": 85, "risk": "High",
        "ai_auto": True, "ai_rec": "e1",
        "created_at": "2026-12-14T09:00:00Z", "assigned_at": "2026-12-14T10:00:00Z", "started_at": "2026-12-14T14:00:00Z",
        "worked_ms": 57600000,
    },
]

PROJECTS = [
    ("p1", "E-Commerce Platform", "Complete e-commerce solution with payments, OAuth, and product catalog.", "Engineering", "In Progress", 65, "2026-11-20", "2027-02-15", "t1", "e5", ["task-12", "task-2", "task-7", "task-13"], ["e1", "e2", "e3", "e5"]),
    ("p4", "Analytics Dashboard", "Interactive metrics dashboard with D3.js visual charts and real-time reports.", "Engineering", "In Progress", 55, "2026-12-01", "2027-01-25", "t1", "e5", ["task-1", "task-8", "task-15"], ["e1", "e5", "e7"]),
    ("p5", "Customer Portal", "Self-service portal for account management and payment gateway refactoring.", "Engineering", "In Progress", 30, "2026-12-10", "2027-02-05", "t1", "e5", ["task-5", "task-9", "task-10"], ["e1", "e3"]),
    ("p2", "Cloud Infrastructure", "Cloud deployment and scaling infrastructure", "Engineering", "In Progress", 25, "2026-12-01", "2027-01-30", "t2", "e8", ["task-14"], ["e8", "e4"]),
    ("p3", "Design System v2", "Complete redesign of the component library", "Design", "In Progress", 60, "2026-11-15", "2027-01-15", "t3", "e7", ["task-4", "task-8"], ["e7"]),
]

NOTIFICATIONS = [
    ("n1", "task_assigned", "New Task Assigned", 'You have been assigned "Build Analytics Dashboard"', "/manager/tasks/task-1", "manager", None, None, False, "2026-12-24T09:00:00Z"),
    ("n2", "deadline_reminder", "Deadline Approaching", '"Build Login API" is due in 2 days', "/employee/tasks/task-7", "employee", None, "e1", False, "2026-12-26T08:00:00Z"),
    ("n3", "high_risk", "High Risk Alert", '"Implement OAuth2 Flow" has been flagged as high risk', "/manager/tasks/task-2", "manager", None, None, False, "2026-12-23T16:00:00Z"),
    ("n4", "task_updated", "Progress Updated", 'Ahmed updated "Build Login API" to 65%', "/manager/tasks/task-7", "manager", None, None, True, "2026-12-23T14:30:00Z"),
    ("n5", "feedback", "Feedback Received", 'Alex Rivera reviewed your completed task "Setup Auth Provider"', "/employee/tasks/task-13", "employee", None, "e1", True, "2026-12-20T14:30:00Z"),
    ("n6", "reassignment", "Task Reassigned", '"Design System Audit" has been reassigned to Fatima Noor', "/manager/tasks/task-4", "manager", None, None, True, "2026-12-21T15:00:00Z"),
    ("n7", "task_completed", "Task Completed", 'Ahmed completed "Setup Auth Provider"', "/manager/tasks/task-13", "manager", None, None, True, "2026-12-20T14:00:00Z"),
    ("n8", "task_assigned", "New Task Assigned", 'You have been assigned "Build Login API"', "/employee/tasks/task-7", "employee", None, "e1", True, "2026-12-12T10:00:00Z"),
]

CHAT_MESSAGES = [
    ("m1", "t1", "u2", "e5", "Welcome to the sprint team chat everyone! Let us review the upcoming OAuth and Analytics goals.", "2026-12-23T09:00:00Z"),
    ("m2", "t1", "u3", "e1", "OAuth implementation is making good progress. Google auth is working, working on GitHub auth next.", "2026-12-23T09:15:00Z"),
    ("m3", "t1", "u5", "e2", "I am available to assist with API endpoint integrations once backend schemas are ready.", "2026-12-23T10:00:00Z"),
    ("m4", "t1", "u6", "e3", "Payment gateway refactoring is underway. Will push updates shortly.", "2026-12-23T10:30:00Z"),
]

WORKING_CALENDAR = {
    "hoursPerDay": 8,
    "workDays": ["Mon", "Tue", "Wed", "Thu", "Fri"],
    "weekendDays": ["Sat", "Sun"],
    "holidays": [
        {"id": "hol-1", "name": "New Year Day", "date": "2026-01-01"},
        {"id": "hol-2", "name": "Pakistan Day", "date": "2026-03-23"},
        {"id": "hol-3", "name": "Labour Day", "date": "2026-05-01"},
        {"id": "hol-4", "name": "Independence Day", "date": "2026-08-14"},
    ],
}

AI_WEIGHTS = {
    "skillMatch": 0.40,
    "availability": 0.20,
    "workloadBalance": 0.15,
    "performance": 0.15,
    "experience": 0.10,
}


def run_seed():
    db = SessionLocal()
    try:
        for u in USERS:
            db.execute(
                text(
                    """
                    INSERT INTO users (id, name, email, username, password_hash, role, title, department, avatar, phone, status, join_date)
                    VALUES (:id, :name, :email, :username, :pw, :role, :title, :dept, :avatar, :phone, :status, :join_date)
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {
                    "id": u[0], "name": u[1], "email": u[2], "username": u[3], "pw": DEMO_PW_HASH,
                    "role": u[4], "title": u[5], "dept": u[6], "avatar": u[7], "phone": u[8],
                    "status": u[9], "join_date": u[10],
                },
            )

        for t in TEAMS:
            db.execute(
                text(
                    """
                    INSERT INTO teams (id, name, department, lead_employee_id, active_projects, completed_projects)
                    VALUES (:id, :name, :dept, NULL, :active_p, :comp_p)
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {"id": t[0], "name": t[1], "dept": t[2], "active_p": t[4], "comp_p": t[5]},
            )

        for e in EMPLOYEES:
            db.execute(
                text(
                    """
                    INSERT INTO employees (
                        id, user_id, team_id, capacity_hours, workload_pct, availability_pct,
                        active_tasks_count, completed_tasks_count, perf_quality, perf_timeliness,
                        perf_reliability, perf_overall, perf_rating, experience_years,
                        similar_tasks_completed, leadership_score, leave_status, status
                    )
                    VALUES (
                        :id, :user_id, :team_id, :capacity, :workload, :availability,
                        :active, :completed, :quality, :timeliness,
                        :reliability, :overall, :rating, :exp,
                        :similar, :lead, 'Active', :status
                    )
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                e,
            )

        for t in TEAMS:
            db.execute(
                text("UPDATE teams SET lead_employee_id = :lead WHERE id = :id"),
                {"lead": t[3], "id": t[0]},
            )
            for member_id in t[6]:
                db.execute(
                    text(
                        """
                        INSERT INTO team_members (team_id, employee_id)
                        VALUES (:tid, :eid)
                        ON CONFLICT (team_id, employee_id) DO NOTHING
                        """
                    ),
                    {"tid": t[0], "eid": member_id},
                )

        skill_to_cat = {}
        for cat_id, cat_name, skills in SKILL_CATEGORIES:
            db.execute(
                text(
                    """
                    INSERT INTO skill_categories (id, name)
                    VALUES (:id, :name)
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {"id": cat_id, "name": cat_name},
            )
            for sk in skills:
                skill_to_cat[sk] = cat_id

        for sk in ALL_SKILLS:
            db.execute(
                text(
                    """
                    INSERT INTO skills (id, name, category_id)
                    VALUES (:id, :name, :cat_id)
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {"id": skill_slug(sk), "name": sk, "cat_id": skill_to_cat.get(sk)},
            )

        for e in EMPLOYEES:
            for sk_name, prof in e["skills"]:
                db.execute(
                    text(
                        """
                        INSERT INTO employee_skills (employee_id, skill_id, proficiency, verified_by)
                        VALUES (:eid, :sid, :prof, 'u2')
                        ON CONFLICT (employee_id, skill_id) DO NOTHING
                        """
                    ),
                    {"eid": e["id"], "sid": skill_slug(sk_name), "prof": prof},
                )

        for t in TASKS:
            db.execute(
                text(
                    """
                    INSERT INTO tasks (
                        id, title, description, department, priority, status, task_type,
                        deadline, estimated_hours, progress, risk_level,
                        assigned_employee_id, assigned_team_id, team_lead_id,
                        ai_auto, ai_overridden, ai_original_recommendation,
                        created_by, created_at, assigned_at, started_at, submitted_at, reviewed_at, completed_at
                    )
                    VALUES (
                        :id, :title, :description, :department, :priority, :status, :type,
                        :deadline, :hours, :progress, :risk,
                        :assigned, :assigned_team_id, :team_lead_id,
                        :ai_auto, FALSE, :ai_rec,
                        'u1', :created_at, :assigned_at, :started_at, :submitted_at, :reviewed_at, :completed_at
                    )
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {
                    "id": t["id"], "title": t["title"], "description": t["description"],
                    "department": t["department"], "priority": t["priority"], "status": t["status"],
                    "type": t["type"], "deadline": t["deadline"], "hours": t["hours"],
                    "progress": t["progress"], "risk": t["risk"],
                    "assigned": t.get("assigned"), "assigned_team_id": t.get("assigned_team_id"),
                    "team_lead_id": t.get("team_lead_id"),
                    "ai_auto": t.get("ai_auto", False), "ai_rec": t.get("ai_rec"),
                    "created_at": t["created_at"], "assigned_at": t.get("assigned_at"),
                    "started_at": t.get("started_at"), "submitted_at": t.get("submitted_at"),
                    "reviewed_at": t.get("reviewed_at"), "completed_at": t.get("completed_at"),
                },
            )

            for sk_name in t.get("skills", []):
                db.execute(
                    text(
                        """
                        INSERT INTO task_required_skills (task_id, skill_id)
                        VALUES (:tid, :sid)
                        ON CONFLICT (task_id, skill_id) DO NOTHING
                        """
                    ),
                    {"tid": t["id"], "sid": skill_slug(sk_name)},
                )

            for idx, (st_id, st_title, st_done) in enumerate(t.get("subtasks", [])):
                db.execute(
                    text(
                        """
                        INSERT INTO task_subtasks (id, task_id, title, completed, sort_order)
                        VALUES (:id, :tid, :title, :done, :order)
                        ON CONFLICT (id) DO NOTHING
                        """
                    ),
                    {"id": st_id, "tid": t["id"], "title": st_title, "done": st_done, "order": idx},
                )

            for emp_id, role_name, prog in t.get("team_members", []):
                db.execute(
                    text(
                        """
                        INSERT INTO task_team_members (task_id, employee_id, role, progress)
                        VALUES (:tid, :eid, :role, :prog)
                        ON CONFLICT (task_id, employee_id) DO NOTHING
                        """
                    ),
                    {"tid": t["id"], "eid": emp_id, "role": role_name, "prog": prog},
                )

            if t.get("worked_ms", 0) > 0:
                db.execute(
                    text(
                        """
                        INSERT INTO time_sessions (id, task_id, employee_id, started_at, ended_at, duration_ms, is_running)
                        VALUES (:id, :tid, :eid, :start_at, :end_at, :dur, FALSE)
                        ON CONFLICT (id) DO NOTHING
                        """
                    ),
                    {
                        "id": f"ts-{t['id']}",
                        "tid": t["id"],
                        "eid": t.get("assigned") or t.get("team_lead_id"),
                        "start_at": t.get("started_at") or t["created_at"],
                        "end_at": t.get("submitted_at") or t.get("completed_at") or t["created_at"],
                        "dur": t["worked_ms"],
                    },
                )

            for c_id, u_id, c_type, c_text, c_at in t.get("comments", []):
                db.execute(
                    text(
                        """
                        INSERT INTO task_comments (id, task_id, user_id, comment_type, text, created_at)
                        VALUES (:id, :tid, :uid, :ctype, :txt, :cat)
                        ON CONFLICT (id) DO NOTHING
                        """
                    ),
                    {"id": c_id, "tid": t["id"], "uid": u_id, "ctype": c_type, "txt": c_text, "cat": c_at},
                )

            for a_id, actor_uid, actor_label, action, details, a_at in t.get("activity", []):
                db.execute(
                    text(
                        """
                        INSERT INTO task_activity_history (id, task_id, actor_user_id, actor_label, action, details, created_at)
                        VALUES (:id, :tid, :uid, :label, :action, :details, :cat)
                        ON CONFLICT (id) DO NOTHING
                        """
                    ),
                    {"id": a_id, "tid": t["id"], "uid": actor_uid, "label": actor_label, "action": action, "details": details, "cat": a_at},
                )

            if t.get("feedback"):
                q, tm, hrs, notes = t["feedback"]
                db.execute(
                    text(
                        """
                        INSERT INTO task_feedback (id, task_id, reviewer_user_id, quality, timeliness, actual_hours, notes, reviewed_at)
                        VALUES (:id, :tid, 'u1', :q, :tm, :hrs, :notes, :rat)
                        ON CONFLICT (task_id) DO NOTHING
                        """
                    ),
                    {
                        "id": f"fb-{t['id']}", "tid": t["id"], "q": q, "tm": tm,
                        "hrs": hrs, "notes": notes, "rat": t.get("reviewed_at") or t["created_at"],
                    },
                )

        for p in PROJECTS:
            db.execute(
                text(
                    """
                    INSERT INTO projects (id, name, description, department, status, progress, start_date, deadline, team_id, team_lead_id, created_by)
                    VALUES (:id, :name, :desc, :dept, :status, :prog, :sdate, :edate, :tid, :lead, 'u1')
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {
                    "id": p[0], "name": p[1], "desc": p[2], "dept": p[3], "status": p[4],
                    "prog": p[5], "sdate": p[6], "edate": p[7], "tid": p[8], "lead": p[9],
                },
            )
            for task_id in p[10]:
                db.execute(
                    text(
                        """
                        INSERT INTO project_tasks (project_id, task_id)
                        VALUES (:pid, :tid)
                        ON CONFLICT (project_id, task_id) DO NOTHING
                        """
                    ),
                    {"pid": p[0], "tid": task_id},
                )
            for emp_id in p[11]:
                db.execute(
                    text(
                        """
                        INSERT INTO project_members (project_id, employee_id)
                        VALUES (:pid, :eid)
                        ON CONFLICT (project_id, employee_id) DO NOTHING
                        """
                    ),
                    {"pid": p[0], "eid": emp_id},
                )

        db.execute(
            text(
                """
                INSERT INTO reassignment_history (id, task_id, from_employee_id, to_employee_id, requested_by, approved_by, reason, status, created_at)
                VALUES ('rh-1', 'task-4', 'e2', 'e7', 'u1', 'u1', 'Balanced workload and stronger Figma/UI-UX skill alignment.', 'completed', '2026-12-21T15:00:00Z')
                ON CONFLICT (id) DO NOTHING
                """
            )
        )

        for n in NOTIFICATIONS:
            db.execute(
                text(
                    """
                    INSERT INTO notifications (id, type, title, message, link, for_role, for_user_id, for_employee_id, is_read, created_at)
                    VALUES (:id, :type, :title, :msg, :link, :role, :uid, :eid, :read, :cat)
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {
                    "id": n[0], "type": n[1], "title": n[2], "msg": n[3], "link": n[4],
                    "role": n[5], "uid": n[6], "eid": n[7], "read": n[8], "cat": n[9],
                },
            )

        for m in CHAT_MESSAGES:
            db.execute(
                text(
                    """
                    INSERT INTO team_messages (id, team_id, sender_user_id, sender_employee_id, text, created_at)
                    VALUES (:id, :tid, :uid, :eid, :txt, :cat)
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {"id": m[0], "tid": m[1], "uid": m[2], "eid": m[3], "txt": m[4], "cat": m[5]},
            )

        settings = [
            ("ai_weights", AI_WEIGHTS),
            ("working_calendar", WORKING_CALENDAR),
            ("schema_version", {"version": 3}),
        ]
        for key, value in settings:
            db.execute(
                text(
                    """
                    INSERT INTO system_settings (key, value_json, updated_by)
                    VALUES (:key, CAST(:val AS jsonb), 'u4')
                    ON CONFLICT (key) DO NOTHING
                    """
                ),
                {"key": key, "val": json.dumps(value)},
            )

        db.commit()
        print("Seed completed successfully! Demo login password for all accounts: demo123")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()