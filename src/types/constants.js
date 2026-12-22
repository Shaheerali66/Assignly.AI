export const LOGO_URL = '/avatars/logo.jpg';

export const AVATAR_URLS = {
  manager: '/avatars/manager.jpg',
  admin: '/avatars/manager.jpg',
  ahmed: '/avatars/ahmed.jpg',
  sara: '/avatars/sara.jpg',
  ali: '/avatars/ali.jpg',
  usman: '/avatars/usman.jpg',
  zara: '/avatars/zara.jpg',
  omar: '/avatars/omar.jpg',
  fatima: '/avatars/fatima.jpg',
  bilal: '/avatars/bilal.jpg',
};

export const ROLES = {
  MANAGER: 'manager',
  TEAM_LEAD: 'teamLead',
  EMPLOYEE: 'employee',
  ADMIN: 'admin',
};

export const ROLE_LABELS = {
  [ROLES.MANAGER]: 'Manager',
  [ROLES.TEAM_LEAD]: 'Team Lead',
  [ROLES.EMPLOYEE]: 'Employee',
  [ROLES.ADMIN]: 'Admin',
};

export const TASK_STATUS = {
  TODO: 'To Do',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  UNDER_REVIEW: 'Under Review',
  BLOCKED: 'Blocked',
  COMPLETED: 'Completed',
};

export const TASK_STATUSES = [
  TASK_STATUS.TODO,
  TASK_STATUS.ASSIGNED,
  TASK_STATUS.IN_PROGRESS,
  TASK_STATUS.UNDER_REVIEW,
  TASK_STATUS.BLOCKED,
  TASK_STATUS.COMPLETED,
];

export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const RISK_LEVELS = ['Low', 'Medium', 'High'];
export const DEPARTMENTS = ['Engineering', 'Design', 'Marketing', 'Finance', 'HR', 'Operations', 'QA'];

export const DEMO_ACCOUNTS = [
  { email: 'manager@assignly.ai', password: 'demo123', role: ROLES.MANAGER },
  { email: 'teamlead@assignly.ai', password: 'demo123', role: ROLES.TEAM_LEAD },
  { email: 'employee@assignly.ai', password: 'demo123', role: ROLES.EMPLOYEE },
  { email: 'admin@assignly.ai', password: 'demo123', role: ROLES.ADMIN },
];

export const USER_EMPLOYEE_MAP = {
  u3: 'e1', // Ahmed Khan (employee login)
  u2: 'e5', // Zara Malik (team lead login)
};

export const ALL_SKILLS = [
  'React', 'Node.js', 'Python', 'JavaScript', 'TypeScript', 'Vue.js', 'Angular',
  'MongoDB', 'PostgreSQL', 'AWS', 'Docker', 'Kubernetes', 'GraphQL', 'REST API',
  'Machine Learning', 'Data Analysis', 'UI/UX Design', 'Figma', 'D3.js',
  'CSS', 'SQL', 'NoSQL', 'Redis', 'Elasticsearch', 'Firebase',
  'Java', 'C#', '.NET', 'PHP', 'Ruby', 'Go', 'Rust',
  'Git', 'CI/CD', 'Testing', 'Agile', 'Scrum', 'DevOps', 'Cloud Computing',
];

export const DEFAULT_SKILL_CATEGORIES = [
  { id: 'cat-1', name: 'Frontend Development', skills: ['React', 'JavaScript', 'TypeScript', 'CSS', 'Vue.js', 'Angular', 'D3.js'] },
  { id: 'cat-2', name: 'Backend & APIs', skills: ['Node.js', 'Python', 'REST API', 'GraphQL', 'PostgreSQL', 'MongoDB', 'Redis'] },
  { id: 'cat-3', name: 'Design & UX', skills: ['UI/UX Design', 'Figma'] },
  { id: 'cat-4', name: 'Cloud & DevOps', skills: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'DevOps', 'Cloud Computing'] },
  { id: 'cat-5', name: 'Data & QA', skills: ['Machine Learning', 'Data Analysis', 'SQL', 'Testing'] },
  { id: 'cat-6', name: 'Management', skills: ['Agile', 'Scrum', 'Git'] },
];

export const DEFAULT_WORKING_CALENDAR = {
  hoursPerDay: 8,
  workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  weekendDays: ['Sat', 'Sun'],
  holidays: [
    { id: 'hol-1', name: 'New Year Day', date: '2026-01-01' },
    { id: 'hol-2', name: 'Pakistan Day', date: '2026-03-23' },
    { id: 'hol-3', name: 'Labour Day', date: '2026-05-01' },
    { id: 'hol-4', name: 'Independence Day', date: '2026-08-14' },
  ],
};

export const SCHEMA_VERSION = 3;
