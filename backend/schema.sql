-- ============================================================
-- Assignly.AI — PostgreSQL Schema (Neon Compatible)
-- Single Source of Truth for Admin, Manager, Team Lead, Employee
-- ============================================================

-- 1. Users (Auth & Role Identity)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  username TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('manager', 'teamLead', 'employee', 'admin')),
  title TEXT NOT NULL DEFAULT 'Team Member',
  department TEXT NOT NULL DEFAULT 'Engineering',
  avatar TEXT,
  phone TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'deactivated')),
  join_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Teams (lead_employee_id FK added after employees table is created)
CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'Engineering',
  lead_employee_id TEXT,
  active_projects INTEGER NOT NULL DEFAULT 0,
  completed_projects INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Employees (Workforce Profile, Metrics & Availability)
CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  capacity_hours INTEGER NOT NULL DEFAULT 40 CHECK (capacity_hours > 0),
  workload_pct INTEGER NOT NULL DEFAULT 0 CHECK (workload_pct BETWEEN 0 AND 100),
  availability_pct INTEGER NOT NULL DEFAULT 100 CHECK (availability_pct BETWEEN 0 AND 100),
  active_tasks_count INTEGER NOT NULL DEFAULT 0,
  completed_tasks_count INTEGER NOT NULL DEFAULT 0,
  perf_quality NUMERIC(5,2) NOT NULL DEFAULT 85,
  perf_timeliness NUMERIC(5,2) NOT NULL DEFAULT 85,
  perf_reliability NUMERIC(5,2) NOT NULL DEFAULT 85,
  perf_overall NUMERIC(5,2) NOT NULL DEFAULT 85,
  perf_rating NUMERIC(3,2) NOT NULL DEFAULT 4.3,
  experience_years INTEGER NOT NULL DEFAULT 1,
  similar_tasks_completed INTEGER NOT NULL DEFAULT 0,
  leadership_score INTEGER NOT NULL DEFAULT 50 CHECK (leadership_score BETWEEN 0 AND 100),
  leave_status TEXT NOT NULL DEFAULT 'Active' CHECK (leave_status IN ('Active', 'On Leave', 'Partial')),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'busy', 'active', 'on_leave', 'deactivated')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Resolve circular FK: teams.lead_employee_id -> employees.id
ALTER TABLE teams DROP CONSTRAINT IF EXISTS fk_teams_lead;
ALTER TABLE teams
  ADD CONSTRAINT fk_teams_lead
  FOREIGN KEY (lead_employee_id) REFERENCES employees(id) ON DELETE SET NULL;

-- 4. Team Members (Many-to-Many)
CREATE TABLE IF NOT EXISTS team_members (
  team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (team_id, employee_id)
);

-- 5. Skill Categories (Admin-managed taxonomy)
CREATE TABLE IF NOT EXISTS skill_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Skills Master List
CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category_id TEXT REFERENCES skill_categories(id) ON DELETE SET NULL
);

-- 7. Employee Skills & Proficiency (with verification)
CREATE TABLE IF NOT EXISTS employee_skills (
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  proficiency INTEGER NOT NULL CHECK (proficiency BETWEEN 0 AND 100),
  verified_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  PRIMARY KEY (employee_id, skill_id)
);

-- 8. Leave Requests (feeds directly into AI availability check)
CREATE TABLE IF NOT EXISTS leave_requests (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  leave_type TEXT NOT NULL DEFAULT 'Casual',
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date >= start_date)
);

-- 9. Projects
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT 'Engineering',
  status TEXT NOT NULL DEFAULT 'In Progress',
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  start_date DATE,
  deadline DATE,
  team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  team_lead_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Project Members
CREATE TABLE IF NOT EXISTS project_members (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, employee_id)
);

-- 11. Tasks (Core Entity — Individual & Team + Optional Parent Decomposition)
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  parent_task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL DEFAULT 'Engineering',
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  status TEXT NOT NULL DEFAULT 'To Do' CHECK (status IN ('To Do', 'Assigned', 'In Progress', 'Under Review', 'Blocked', 'Completed')),
  task_type TEXT NOT NULL DEFAULT 'Individual' CHECK (task_type IN ('Individual', 'Team')),
  deadline DATE,
  estimated_hours NUMERIC(6,2) NOT NULL DEFAULT 8,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  risk_level TEXT NOT NULL DEFAULT 'Low' CHECK (risk_level IN ('Low', 'Medium', 'High')),
  blocker_reason TEXT,
  assigned_employee_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  assigned_team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  team_lead_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  ai_auto BOOLEAN NOT NULL DEFAULT FALSE,
  ai_overridden BOOLEAN NOT NULL DEFAULT FALSE,
  ai_original_recommendation TEXT REFERENCES employees(id) ON DELETE SET NULL,
  ai_match_score NUMERIC(5,2),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Project Tasks (Many-to-Many: supports tasks linked to multiple projects like task-8)
CREATE TABLE IF NOT EXISTS project_tasks (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, task_id)
);

-- 13. Task Required Skills
CREATE TABLE IF NOT EXISTS task_required_skills (
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, skill_id)
);

-- 14. Task Checklist Subtasks (st-1 .. st-10 style)
CREATE TABLE IF NOT EXISTS task_subtasks (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Task Team Members (for Team tasks like task-12)
CREATE TABLE IF NOT EXISTS task_team_members (
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  PRIMARY KEY (task_id, employee_id)
);

-- 16. Task Time Tracking Sessions
CREATE TABLE IF NOT EXISTS time_sessions (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  employee_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  duration_ms BIGINT NOT NULL DEFAULT 0,
  is_running BOOLEAN NOT NULL DEFAULT FALSE
);

-- 17. Task Comments & Blockers
CREATE TABLE IF NOT EXISTS task_comments (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  comment_type TEXT NOT NULL DEFAULT 'comment' CHECK (comment_type IN ('comment', 'blocker', 'revision')),
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Task Activity History (timeline on TaskDetailPage)
CREATE TABLE IF NOT EXISTS task_activity_history (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_label TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 19. Task Feedback (feeds "Track & Learn" & actual vs estimated analytics)
CREATE TABLE IF NOT EXISTS task_feedback (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL UNIQUE REFERENCES tasks(id) ON DELETE CASCADE,
  reviewer_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  quality NUMERIC(3,2) CHECK (quality BETWEEN 0 AND 5),
  timeliness NUMERIC(3,2) CHECK (timeliness BETWEEN 0 AND 5),
  actual_hours NUMERIC(6,2),
  notes TEXT,
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. AI Recommendations Log (stores scores, explanations & manager decisions)
CREATE TABLE IF NOT EXISTS ai_recommendations (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  candidate_employee_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  rec_type TEXT NOT NULL DEFAULT 'individual' CHECK (rec_type IN ('individual', 'team')),
  final_score NUMERIC(5,2) NOT NULL,
  breakdown_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  reasons_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  team_payload_json JSONB,
  manager_action TEXT NOT NULL DEFAULT 'pending' CHECK (manager_action IN ('pending', 'accepted', 'overridden', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. Reassignment History & Team Lead Requests
CREATE TABLE IF NOT EXISTS reassignment_history (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  from_employee_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  to_employee_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  requested_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. Risk Alert Dismissals (per user)
CREATE TABLE IF NOT EXISTS risk_dismissals (
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  dismissed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (task_id, user_id)
);

-- 23. Role & User-Scoped Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  for_role TEXT CHECK (for_role IS NULL OR for_role IN ('manager', 'teamLead', 'employee', 'admin')),
  for_user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  for_employee_id TEXT REFERENCES employees(id) ON DELETE CASCADE,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. Team Chat Messages (TeamChatFloating)
CREATE TABLE IF NOT EXISTS team_messages (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  sender_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  sender_employee_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 25. System Settings (AI scoring weights, working calendar, holidays)
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 26. Audit Logs (Admin governance & viva traceability)
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_employees_team ON employees(team_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assigned_employee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_team ON tasks(assigned_team_id);
CREATE INDEX IF NOT EXISTS idx_tasks_deadline ON tasks(deadline);
CREATE INDEX IF NOT EXISTS idx_time_sessions_task ON time_sessions(task_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_task ON task_comments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_activity_task ON task_activity_history(task_id);
CREATE INDEX IF NOT EXISTS idx_ai_rec_task ON ai_recommendations(task_id);
CREATE INDEX IF NOT EXISTS idx_notifications_role_user ON notifications(for_role, for_user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_emp ON notifications(for_employee_id, is_read);
CREATE INDEX IF NOT EXISTS idx_team_messages_team ON team_messages(team_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);