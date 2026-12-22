import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { mockTasks, mockEmployees, mockNotifications, mockTeams, mockProjects, mockUsers } from '../data/mockData';
import { TASK_STATUS, SCHEMA_VERSION, USER_EMPLOYEE_MAP, ROLES, AVATAR_URLS, DEFAULT_SKILL_CATEGORIES, DEFAULT_WORKING_CALENDAR } from '../types/constants';

const AppContext = createContext(null);

const initialChatMessages = [
  { id: 'm1', teamId: 't1', senderId: 'e5', senderName: 'Zara Malik', senderRole: 'Team Lead', avatar: AVATAR_URLS.zara, text: 'Welcome to the sprint team chat everyone! Let us review the upcoming OAuth and Analytics goals.', timestamp: '2024-10-17T09:00:00' },
  { id: 'm2', teamId: 't1', senderId: 'e1', senderName: 'Ahmed Khan', senderRole: 'Senior Frontend Engineer', avatar: AVATAR_URLS.ahmed, text: 'OAuth implementation is making good progress. Google auth is working, working on GitHub auth next.', timestamp: '2024-10-17T09:15:00' },
  { id: 'm3', teamId: 't1', senderId: 'e2', senderName: 'Sara Chen', senderRole: 'Full Stack Engineer', avatar: AVATAR_URLS.sara, text: 'I am available to assist with API endpoint integrations once backend schemas are ready.', timestamp: '2024-10-17T10:00:00' },
  { id: 'm4', teamId: 't1', senderId: 'e3', senderName: 'Ali Hassan', senderRole: 'Backend Engineer', avatar: AVATAR_URLS.ali, text: 'Payment gateway refactoring is underway. Will push updates shortly.', timestamp: '2024-10-17T10:30:00' },
];

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_TASKS':
      return { ...state, tasks: action.payload };
    case 'ADD_TASK':
      return { ...state, tasks: [...state.tasks, action.payload] };
    case 'UPDATE_TASK':
      return { ...state, tasks: state.tasks.map(t => t.id === action.payload.id ? { ...t, ...action.payload } : t) };
    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter(t => t.id !== action.payload) };
    case 'SET_EMPLOYEES':
      return { ...state, employees: action.payload };
    case 'ADD_EMPLOYEE':
      return { ...state, employees: [...state.employees, action.payload] };
    case 'UPDATE_EMPLOYEE':
      return { ...state, employees: state.employees.map(e => e.id === action.payload.id ? { ...e, ...action.payload } : e) };
    case 'SET_TEAMS':
      return { ...state, teams: action.payload };
    case 'ADD_TEAM':
      return { ...state, teams: [...state.teams, action.payload] };
    case 'UPDATE_TEAM':
      return { ...state, teams: state.teams.map(t => t.id === action.payload.id ? { ...t, ...action.payload } : t) };
    case 'DELETE_TEAM':
      return { ...state, teams: state.teams.filter(t => t.id !== action.payload) };
    case 'SET_SKILL_CATEGORIES':
      return { ...state, skillCategories: action.payload };
    case 'SET_WORKING_CALENDAR':
      return { ...state, workingCalendar: action.payload };
    case 'SET_REASSIGNMENT_HISTORY':
      return { ...state, reassignmentHistory: action.payload };
    case 'ADD_REASSIGNMENT_HISTORY':
      return { ...state, reassignmentHistory: [action.payload, ...state.reassignmentHistory] };
    case 'DISMISS_RISK':
      return { ...state, dismissedRisks: [...state.dismissedRisks, action.payload] };
    case 'SET_PROJECTS':
      return { ...state, projects: action.payload };
    case 'SET_NOTIFICATIONS':
      return { ...state, notifications: action.payload };
    case 'ADD_NOTIFICATION':
      return { ...state, notifications: [action.payload, ...state.notifications] };
    case 'MARK_NOTIFICATION_READ':
      return { ...state, notifications: state.notifications.map(n => n.id === action.payload ? { ...n, read: true } : n) };
    case 'MARK_ALL_NOTIFICATIONS_READ':
      return { ...state, notifications: state.notifications.map(n => ({ ...n, read: true })) };
    case 'SET_CHAT_MESSAGES':
      return { ...state, teamChatMessages: action.payload };
    case 'ADD_CHAT_MESSAGE':
      return { ...state, teamChatMessages: [...state.teamChatMessages, action.payload] };
    case 'SET_SEARCH_QUERY':
      return { ...state, searchQuery: action.payload };
    default:
      return state;
  }
}

const initialState = {
  tasks: [],
  employees: [],
  teams: [],
  projects: [],
  notifications: [],
  teamChatMessages: [],
  searchQuery: '',
  skillCategories: DEFAULT_SKILL_CATEGORIES,
  workingCalendar: DEFAULT_WORKING_CALENDAR,
  reassignmentHistory: [
    {
      id: 'rh-1',
      taskId: 'task-4',
      taskTitle: 'Design System Audit',
      fromName: 'Sara Chen',
      toName: 'Fatima Noor',
      reason: 'Balanced workload and stronger Figma/UI-UX skill alignment.',
      date: '2024-10-16T15:00:00',
    },
  ],
  dismissedRisks: [],
};

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Initialize state from localStorage or mock defaults
  useEffect(() => {
    const schemaVersion = localStorage.getItem('assignly_schema_version');
    const needsReset = !schemaVersion || parseInt(schemaVersion) < SCHEMA_VERSION;

    if (needsReset) {
      localStorage.removeItem('assignly_tasks');
      localStorage.removeItem('assignly_employees');
      localStorage.removeItem('assignly_teams');
      localStorage.removeItem('assignly_notifications');
      localStorage.removeItem('assignly_team_chat');
      localStorage.setItem('assignly_schema_version', String(SCHEMA_VERSION));
    }

    const savedTasks = localStorage.getItem('assignly_tasks');
    const savedEmployees = localStorage.getItem('assignly_employees');
    const savedTeams = localStorage.getItem('assignly_teams');
    const savedNotifications = localStorage.getItem('assignly_notifications');
    const savedChat = localStorage.getItem('assignly_team_chat');

    dispatch({ type: 'SET_TASKS', payload: savedTasks ? JSON.parse(savedTasks) : mockTasks });
    dispatch({ type: 'SET_EMPLOYEES', payload: savedEmployees ? JSON.parse(savedEmployees) : mockEmployees });
    dispatch({ type: 'SET_TEAMS', payload: savedTeams ? JSON.parse(savedTeams) : mockTeams });
    dispatch({ type: 'SET_PROJECTS', payload: mockProjects });
    dispatch({ type: 'SET_NOTIFICATIONS', payload: savedNotifications ? JSON.parse(savedNotifications) : mockNotifications });
    dispatch({ type: 'SET_CHAT_MESSAGES', payload: savedChat ? JSON.parse(savedChat) : initialChatMessages });
    const savedCats = localStorage.getItem('assignly_skill_categories');
    const savedCal = localStorage.getItem('assignly_working_calendar');
    const savedHistory = localStorage.getItem('assignly_reassignment_history');
    if (savedCats) dispatch({ type: 'SET_SKILL_CATEGORIES', payload: JSON.parse(savedCats) });
    if (savedCal) dispatch({ type: 'SET_WORKING_CALENDAR', payload: JSON.parse(savedCal) });
    if (savedHistory) dispatch({ type: 'SET_REASSIGNMENT_HISTORY', payload: JSON.parse(savedHistory) });
  }, []);

  // Persist tasks
  useEffect(() => {
    if (state.tasks.length > 0) {
      localStorage.setItem('assignly_tasks', JSON.stringify(state.tasks));
    }
  }, [state.tasks]);

  // Persist employees
  useEffect(() => {
    if (state.employees.length > 0) {
      localStorage.setItem('assignly_employees', JSON.stringify(state.employees));
    }
  }, [state.employees]);

  // Persist teams
  useEffect(() => {
    if (state.teams.length > 0) {
      localStorage.setItem('assignly_teams', JSON.stringify(state.teams));
    }
  }, [state.teams]);

  // Persist notifications
  useEffect(() => {
    if (state.notifications.length > 0) {
      localStorage.setItem('assignly_notifications', JSON.stringify(state.notifications));
    }
  }, [state.notifications]);

  // Persist chat
  useEffect(() => {
    if (state.teamChatMessages.length > 0) {
      localStorage.setItem('assignly_team_chat', JSON.stringify(state.teamChatMessages));
    }
  }, [state.teamChatMessages]);

  // ─── Helpers ───

  const addNotification = useCallback((notification) => {
    const newNotification = {
      ...notification,
      id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_NOTIFICATION', payload: newNotification });
  }, []);

  const addActivityToTask = useCallback((taskId, action, by, details) => {
    const entry = { action, by, at: new Date().toISOString(), details };
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        activityHistory: [...(state.tasks.find(t => t.id === taskId)?.activityHistory || []), entry],
      },
    });
  }, [state.tasks]);

  // ─── Task CRUD ───

  const addTask = useCallback((task) => {
    const newTask = {
      ...task,
      id: `task-${Date.now()}`,
      status: TASK_STATUS.TODO,
      progress: 0,
      createdAt: new Date().toISOString(),
      createdBy: 'u1',
      assignedAt: null,
      startedAt: null,
      submittedAt: null,
      reviewedAt: null,
      completedAt: null,
      assignedTo: null,
      assignedTeamId: null,
      teamLeadId: null,
      teamMembers: null,
      timeTracking: { sessions: [], totalWorkedMs: 0, isRunning: false, lastResumedAt: null },
      activityHistory: [
        { action: 'created', by: 'u1', at: new Date().toISOString(), details: 'Task created' },
      ],
      aiAssignment: { auto: false, overridden: false, originalRecommendation: null },
      subtasks: [],
      comments: [],
      riskLevel: 'Low',
    };
    dispatch({ type: 'ADD_TASK', payload: newTask });
    return newTask;
  }, []);

  const updateTask = useCallback((taskId, updates) => {
    dispatch({ type: 'UPDATE_TASK', payload: { id: taskId, ...updates } });
  }, []);

  // ─── Individual Assignment ───

  const assignTaskIndividual = useCallback((taskId, employeeId, aiData = {}) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const emp = state.employees.find(e => e.id === employeeId);
    if (!emp) return;

    const now = new Date().toISOString();

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        assignedTo: employeeId,
        status: TASK_STATUS.ASSIGNED,
        assignedAt: now,
        taskType: 'Individual',
        aiAssignment: {
          auto: aiData.auto !== false,
          overridden: false,
          originalRecommendation: employeeId,
          matchScore: aiData.matchScore || null,
        },
        activityHistory: [
          ...(task.activityHistory || []),
          {
            action: 'assigned',
            by: aiData.auto !== false ? 'ai' : 'u1',
            at: now,
            details: `${aiData.auto !== false ? 'AI' : 'Manager'} assigned to ${emp.name}`,
          },
        ],
      },
    });

    const workloadIncrease = Math.min(25, Math.round(((task.estimatedHours || 8) / emp.capacity) * 100));
    dispatch({
      type: 'UPDATE_EMPLOYEE',
      payload: {
        id: emp.id,
        workload: Math.min(100, emp.workload + workloadIncrease),
        activeTasks: emp.activeTasks + 1,
      },
    });

    addNotification({
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `You have been assigned "${task.title}"`,
      link: `/employee/tasks/${taskId}`,
      forRole: 'employee',
      forEmployee: employeeId,
    });

    addNotification({
      type: 'task_assigned',
      title: 'Task Assigned',
      message: `"${task.title}" has been assigned to ${emp.name}`,
      link: `/manager/tasks/${taskId}`,
      forRole: 'manager',
    });
  }, [state.tasks, state.employees, addNotification]);

  // ─── Team Assignment ───

  const assignTaskTeam = useCallback((taskId, teamData) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date().toISOString();
    const teamMembers = teamData.members.map(m => ({
      employeeId: m.employeeId,
      role: m.role,
      progress: 0,
    }));

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.ASSIGNED,
        assignedAt: now,
        taskType: 'Team',
        assignedTeamId: `team-${Date.now()}`,
        teamLeadId: teamData.leadId,
        teamMembers,
        aiAssignment: {
          auto: false,
          overridden: false,
          originalRecommendation: null,
        },
        activityHistory: [
          ...(task.activityHistory || []),
          {
            action: 'team_assigned',
            by: 'u1',
            at: now,
            details: `Team of ${teamMembers.length} assigned. Lead: ${state.employees.find(e => e.id === teamData.leadId)?.name || 'TBD'}`,
          },
        ],
      },
    });

    for (const member of teamData.members) {
      const emp = state.employees.find(e => e.id === member.employeeId);
      if (emp) {
        const workloadIncrease = Math.min(15, Math.round(((task.estimatedHours || 8) / teamMembers.length / emp.capacity) * 100));
        dispatch({
          type: 'UPDATE_EMPLOYEE',
          payload: {
            id: emp.id,
            workload: Math.min(100, emp.workload + workloadIncrease),
            activeTasks: emp.activeTasks + 1,
          },
        });
      }

      addNotification({
        type: 'team_assigned',
        title: 'Team Task Assigned',
        message: `You have been assigned to team for "${task.title}"`,
        link: `/employee/tasks/${taskId}`,
        forRole: 'employee',
        forEmployee: member.employeeId,
      });
    }

    if (teamData.leadId) {
      addNotification({
        type: 'team_lead_assigned',
        title: 'Team Lead Assignment',
        message: `You have been assigned as Team Lead for "${task.title}"`,
        link: `/team-lead/team-tasks`,
        forRole: 'teamLead',
        forEmployee: teamData.leadId,
      });
    }
  }, [state.tasks, state.employees, addNotification]);

  // ─── Reassign Task ───

  const reassignTask = useCallback((taskId, newEmployeeId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const newEmp = state.employees.find(e => e.id === newEmployeeId);
    if (!newEmp) return;

    const now = new Date().toISOString();

    if (task.assignedTo) {
      const oldEmp = state.employees.find(e => e.id === task.assignedTo);
      if (oldEmp) {
        dispatch({
          type: 'UPDATE_EMPLOYEE',
          payload: {
            id: oldEmp.id,
            workload: Math.max(0, oldEmp.workload - 15),
            activeTasks: Math.max(0, oldEmp.activeTasks - 1),
          },
        });
      }
    }

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        assignedTo: newEmployeeId,
        assignedAt: now,
        aiAssignment: {
          ...task.aiAssignment,
          overridden: true,
        },
        activityHistory: [
          ...(task.activityHistory || []),
          { action: 'reassigned', by: 'u1', at: now, details: `Manager reassigned to ${newEmp.name}` },
        ],
      },
    });

    const workloadIncrease = Math.min(20, Math.round(((task.estimatedHours || 8) / newEmp.capacity) * 100));
    dispatch({
      type: 'UPDATE_EMPLOYEE',
      payload: {
        id: newEmp.id,
        workload: Math.min(100, newEmp.workload + workloadIncrease),
        activeTasks: newEmp.activeTasks + 1,
      },
    });

    addNotification({
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `You have been assigned "${task.title}"`,
      link: `/employee/tasks/${taskId}`,
      forRole: 'employee',
      forEmployee: newEmployeeId,
    });
  }, [state.tasks, state.employees, addNotification]);

  // ─── Task Status Actions ───

  const startTask = useCallback((taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date().toISOString();
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.IN_PROGRESS,
        startedAt: task.startedAt || now,
        timeTracking: {
          ...task.timeTracking,
          isRunning: true,
          lastResumedAt: now,
        },
        activityHistory: [
          ...(task.activityHistory || []),
          { action: 'started', by: task.assignedTo || 'unknown', at: now, details: 'Task started' },
        ],
      },
    });

    addNotification({
      type: 'task_started',
      title: 'Task Started',
      message: `"${task.title}" has been started`,
      link: `/manager/tasks/${taskId}`,
      forRole: 'manager',
    });
  }, [state.tasks, addNotification]);

  const pauseTask = useCallback((taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task || !task.timeTracking?.isRunning) return;

    const now = new Date();
    const lastResumed = new Date(task.timeTracking.lastResumedAt);
    const sessionDuration = now.getTime() - lastResumed.getTime();

    const newSession = {
      startedAt: task.timeTracking.lastResumedAt,
      endedAt: now.toISOString(),
      durationMs: sessionDuration,
    };

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        timeTracking: {
          sessions: [...(task.timeTracking.sessions || []), newSession],
          totalWorkedMs: (task.timeTracking.totalWorkedMs || 0) + sessionDuration,
          isRunning: false,
          lastResumedAt: null,
        },
      },
    });
  }, [state.tasks]);

  const resumeTask = useCallback((taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.IN_PROGRESS,
        timeTracking: {
          ...task.timeTracking,
          isRunning: true,
          lastResumedAt: new Date().toISOString(),
        },
      },
    });
  }, [state.tasks]);

  const submitTaskForReview = useCallback((taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date();
    let timeTracking = { ...task.timeTracking };

    if (timeTracking.isRunning && timeTracking.lastResumedAt) {
      const lastResumed = new Date(timeTracking.lastResumedAt);
      const sessionDuration = now.getTime() - lastResumed.getTime();
      timeTracking = {
        sessions: [...(timeTracking.sessions || []), {
          startedAt: timeTracking.lastResumedAt,
          endedAt: now.toISOString(),
          durationMs: sessionDuration,
        }],
        totalWorkedMs: (timeTracking.totalWorkedMs || 0) + sessionDuration,
        isRunning: false,
        lastResumedAt: null,
      };
    }

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.UNDER_REVIEW,
        submittedAt: now.toISOString(),
        progress: 100,
        timeTracking,
        activityHistory: [
          ...(task.activityHistory || []),
          { action: 'submitted', by: task.assignedTo || 'unknown', at: now.toISOString(), details: 'Submitted for review' },
        ],
      },
    });

    addNotification({
      type: 'task_submitted',
      title: 'Task Submitted for Review',
      message: `"${task.title}" has been submitted for review`,
      link: `/manager/tasks/${taskId}`,
      forRole: 'manager',
    });
  }, [state.tasks, addNotification]);

  const approveTask = useCallback((taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date().toISOString();
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.COMPLETED,
        reviewedAt: now,
        completedAt: now,
        progress: 100,
        activityHistory: [
          ...(task.activityHistory || []),
          { action: 'approved', by: 'u1', at: now, details: 'Task approved and completed' },
        ],
      },
    });

    if (task.assignedTo) {
      const emp = state.employees.find(e => e.id === task.assignedTo);
      if (emp) {
        dispatch({
          type: 'UPDATE_EMPLOYEE',
          payload: {
            id: emp.id,
            workload: Math.max(0, emp.workload - 15),
            activeTasks: Math.max(0, emp.activeTasks - 1),
            completedTasks: emp.completedTasks + 1,
          },
        });
      }
    }

    addNotification({
      type: 'task_completed',
      title: 'Task Completed',
      message: `"${task.title}" has been approved and completed`,
      link: `/employee/tasks/${taskId}`,
      forRole: 'employee',
      forEmployee: task.assignedTo,
    });
  }, [state.tasks, state.employees, addNotification]);

  const requestRevision = useCallback((taskId, notes = '') => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date().toISOString();
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.IN_PROGRESS,
        reviewedAt: now,
        progress: Math.max(50, (task.progress || 100) - 20),
        activityHistory: [
          ...(task.activityHistory || []),
          { action: 'revision_requested', by: 'u1', at: now, details: notes || 'Changes requested by manager' },
        ],
      },
    });

    addNotification({
      type: 'task_revision',
      title: 'Revision Requested',
      message: `Changes requested for "${task.title}"${notes ? ': ' + notes : ''}`,
      link: `/employee/tasks/${taskId}`,
      forRole: 'employee',
      forEmployee: task.assignedTo,
    });
  }, [state.tasks, addNotification]);

  // ─── Progress Update ───

  const updateTaskProgress = useCallback((taskId, progress) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    dispatch({ type: 'UPDATE_TASK', payload: { id: taskId, progress } });
  }, [state.tasks]);

  // ─── My Team Member Management ───

  const addTeamMember = useCallback((memberData) => {
    const empId = memberData.id || `e${Date.now()}`;
    const userId = memberData.userId || `u${Date.now()}`;

    const newEmp = {
      id: empId,
      name: memberData.name,
      email: memberData.email,
      title: memberData.title || memberData.role || 'Software Engineer',
      department: memberData.department || 'Engineering',
      avatar: memberData.avatar || AVATAR_URLS.ahmed,
      teamId: memberData.teamId || 't1',
      skills: memberData.skills || [{ name: 'React', proficiency: 80 }],
      workload: memberData.workload || 0,
      capacity: 40,
      activeTasks: 0,
      completedTasks: 0,
      performance: { quality: memberData.performance || 85, timeliness: 85, reliability: 85, overall: memberData.performance || 85, rating: 4.5 },
      availability: memberData.availability || 100,
      experience: memberData.experience || 2,
      similarTasksCompleted: 0,
      leadershipScore: 60,
      status: 'active',
    };

    const newUser = {
      id: userId,
      name: memberData.name,
      email: memberData.email,
      role: ROLES.EMPLOYEE,
      title: memberData.title || memberData.role || 'Software Engineer',
      department: memberData.department || 'Engineering',
      avatar: memberData.avatar || AVATAR_URLS.ahmed,
      status: 'active',
      joinDate: new Date().toISOString().split('T')[0],
    };

    // Account credentials for login
    const newAccount = {
      email: memberData.email,
      username: memberData.username || memberData.email.split('@')[0],
      password: memberData.tempPassword || 'demo123',
      role: ROLES.EMPLOYEE,
      userId,
    };

    // Save account & user to localStorage
    const savedAccounts = localStorage.getItem('assignly_accounts');
    const accounts = savedAccounts ? JSON.parse(savedAccounts) : [];
    accounts.push(newAccount);
    localStorage.setItem('assignly_accounts', JSON.stringify(accounts));

    const savedUsers = localStorage.getItem('assignly_dynamic_users');
    const usersList = savedUsers ? JSON.parse(savedUsers) : [...mockUsers];
    usersList.push(newUser);
    localStorage.setItem('assignly_dynamic_users', JSON.stringify(usersList));

    // Update state employees
    dispatch({ type: 'ADD_EMPLOYEE', payload: newEmp });

    // Update team members
    const targetTeam = state.teams.find(t => t.id === newEmp.teamId);
    if (targetTeam) {
      dispatch({
        type: 'UPDATE_TEAM',
        payload: {
          ...targetTeam,
          members: [...new Set([...targetTeam.members, empId])],
        },
      });
    }

    // Simulated email invitation notification
    addNotification({
      type: 'email_invitation',
      title: `EMAIL SENT to ${memberData.email}`,
      message: `Subject: Welcome to Assignly AI — Team Assignment\nHi ${memberData.name}, you have been added to ${targetTeam?.name || 'Frontend Team'}.\nUsername: ${newAccount.username}\nTemporary Password: ${newAccount.password}\nPlease log in and change your password.`,
      link: null,
      forRole: 'teamLead',
    });

    return newEmp;
  }, [state.teams, addNotification]);

  const removeTeamMember = useCallback((employeeId) => {
    const emp = state.employees.find(e => e.id === employeeId);
    if (!emp) return;

    // 1. Set employee status to deactivated
    dispatch({
      type: 'UPDATE_EMPLOYEE',
      payload: { id: employeeId, status: 'deactivated', activeTasks: 0, workload: 0 },
    });

    // 2. Remove employee from active team members list
    if (emp.teamId) {
      const team = state.teams.find(t => t.id === emp.teamId);
      if (team) {
        dispatch({
          type: 'UPDATE_TEAM',
          payload: {
            ...team,
            members: team.members.filter(m => m !== employeeId),
          },
        });
      }
    }

    // 3. Mark dynamic user as deactivated
    const savedUsers = localStorage.getItem('assignly_dynamic_users');
    const usersList = savedUsers ? JSON.parse(savedUsers) : [...mockUsers];
    const updatedUsers = usersList.map(u => u.email === emp.email || u.id === USER_EMPLOYEE_MAP[u.id] ? { ...u, status: 'deactivated' } : u);
    localStorage.setItem('assignly_dynamic_users', JSON.stringify(updatedUsers));
  }, [state.employees, state.teams]);

  // ─── Team Group Chat ───

  const sendTeamChatMessage = useCallback(({ teamId, text, senderId }) => {
    const emp = state.employees.find(e => e.id === senderId);
    const isLead = state.teams.find(t => t.id === teamId)?.lead === senderId;

    const newMsg = {
      id: `m-${Date.now()}`,
      teamId,
      senderId,
      senderName: emp?.name || 'Team Member',
      senderRole: isLead ? 'Team Lead' : (emp?.title || 'Engineer'),
      avatar: emp?.avatar || AVATAR_URLS.ahmed,
      text,
      timestamp: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: newMsg });
  }, [state.employees, state.teams]);

  // ─── Project Calculations ───

  const calculateProjectProgress = useCallback((projectId) => {
    const project = state.projects.find(p => p.id === projectId);
    if (!project) return 0;

    // Find all tasks linked to this project or with project matching department
    const projTasks = state.tasks.filter(t => 
      project.taskIds?.includes(t.id) || t.assignedProject === projectId
    );

    if (projTasks.length === 0) return project.progress || 0;
    const totalProgress = projTasks.reduce((sum, t) => sum + (t.progress || 0), 0);
    return Math.round(totalProgress / projTasks.length);
  }, [state.projects, state.tasks]);

  // ─── Query Helpers ───

  const markNotificationRead = useCallback((id) => dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id }), []);
  const markAllNotificationsRead = useCallback(() => dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' }), []);

  const getEmployeeById = useCallback((id) => state.employees.find(e => e.id === id), [state.employees]);
  const getTaskById = useCallback((id) => state.tasks.find(t => t.id === id), [state.tasks]);
  const getTeamById = useCallback((id) => state.teams.find(t => t.id === id), [state.teams]);
  const getProjectById = useCallback((id) => state.projects.find(p => p.id === id), [state.projects]);

  const getCurrentEmployeeId = useCallback((userId) => {
    return USER_EMPLOYEE_MAP[userId] || null;
  }, []);

  const getTasksByEmployee = useCallback((empId) => {
    return state.tasks.filter(t => {
      if (t.assignedTo === empId) return true;
      if (t.teamMembers && t.teamMembers.some(m => m.employeeId === empId)) return true;
      return false;
    });
  }, [state.tasks]);

  const getTasksByStatus = useCallback((status) => state.tasks.filter(t => t.status === status), [state.tasks]);
  
  const getTasksByTeam = useCallback((teamId) => {
    const team = state.teams.find(t => t.id === teamId);
    if (!team) return [];
    return state.tasks.filter(t => 
      team.members.includes(t.assignedTo) ||
      (t.teamMembers && t.teamMembers.some(m => team.members.includes(m.employeeId)))
    );
  }, [state.tasks, state.teams]);

  const getUnreadNotificationCount = useCallback((role) => {
    return state.notifications.filter(n => !n.read && (!n.forRole || n.forRole === role)).length;
  }, [state.notifications]);

  const searchAll = useCallback((query) => {
    if (!query) return { tasks: [], employees: [], projects: [] };
    const q = query.toLowerCase();
    return {
      tasks: state.tasks.filter(t => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)),
      employees: state.employees.filter(e => e.name.toLowerCase().includes(q) || e.title.toLowerCase().includes(q)),
      projects: state.projects.filter(p => p.name.toLowerCase().includes(q)),
    };
  }, [state.tasks, state.employees, state.projects]);

  // ─── Task Comments, Blockers, Reviews & Admin helpers ───

  const addTaskComment = useCallback((taskId, comment) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const entry = {
      id: `c-${Date.now()}`,
      userId: comment.userId || 'u1',
      userName: comment.userName || 'Member',
      type: comment.type || 'comment',
      text: comment.text,
      createdAt: new Date().toISOString(),
    };
    dispatch({
      type: 'UPDATE_TASK',
      payload: { id: taskId, comments: [...(task.comments || []), entry] },
    });
  }, [state.tasks]);

  const reportTaskBlocker = useCallback((taskId, reason, userInfo = {}) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const now = new Date().toISOString();
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.BLOCKED,
        blockerReason: reason,
        comments: [
          ...(task.comments || []),
          { id: `c-${Date.now()}`, userId: userInfo.id || 'u3', userName: userInfo.name || 'Employee', type: 'blocker', text: `Blocker reported: ${reason}`, createdAt: now },
        ],
        activityHistory: [
          ...(task.activityHistory || []),
          { action: 'blocked', by: userInfo.id || 'u3', at: now, details: `Blocker reported: ${reason}` },
        ],
      },
    });
    addNotification({
      type: 'high_risk',
      title: 'Blocker Reported',
      message: `"${task.title}" is blocked: ${reason}`,
      link: `/tasks/${taskId}`,
      forRole: 'manager',
    });
  }, [state.tasks, addNotification]);

  const submitTaskReview = useCallback((taskId, feedback) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        feedback: {
          ...feedback,
          reviewedAt: new Date().toISOString(),
        },
      },
    });
  }, [state.tasks]);

  const addReassignmentHistory = useCallback((entry) => {
    const item = { id: `rh-${Date.now()}`, date: new Date().toISOString(), ...entry };
    dispatch({ type: 'ADD_REASSIGNMENT_HISTORY', payload: item });
    const next = [item, ...state.reassignmentHistory];
    localStorage.setItem('assignly_reassignment_history', JSON.stringify(next));
  }, [state.reassignmentHistory]);

  const dismissRiskAlert = useCallback((taskId) => {
    dispatch({ type: 'DISMISS_RISK', payload: taskId });
  }, []);

  const addEmployee = useCallback((empData) => {
    const newEmp = {
      id: `e${Date.now()}`,
      name: empData.name,
      email: empData.email,
      title: empData.title || 'Software Engineer',
      department: empData.department || 'Engineering',
      avatar: empData.avatar || null,
      teamId: empData.teamId || 't1',
      skills: empData.skills || [],
      workload: Number(empData.workload) || 0,
      capacity: Number(empData.capacity) || 40,
      activeTasks: 0,
      completedTasks: 0,
      performance: { quality: 85, timeliness: 85, reliability: 85, overall: 85, rating: 4.3 },
      availability: Math.max(0, 100 - (Number(empData.workload) || 0)),
      experience: Number(empData.experience) || 2,
      similarTasksCompleted: 0,
      leadershipScore: 60,
      status: 'available',
      leaveStatus: empData.leaveStatus || 'Active',
    };
    dispatch({ type: 'ADD_EMPLOYEE', payload: newEmp });
    return newEmp;
  }, []);

  const updateEmployeeProfile = useCallback((empId, updates) => {
    dispatch({ type: 'UPDATE_EMPLOYEE', payload: { id: empId, ...updates } });
  }, []);

  const addTeam = useCallback((teamData) => {
    const newTeam = {
      id: `t${Date.now()}`,
      name: teamData.name,
      department: teamData.department || 'Engineering',
      lead: teamData.lead || null,
      members: teamData.members || [],
      activeProjects: 0,
      completedProjects: 0,
    };
    dispatch({ type: 'ADD_TEAM', payload: newTeam });
    return newTeam;
  }, []);

  const deleteTeam = useCallback((teamId) => {
    dispatch({ type: 'DELETE_TEAM', payload: teamId });
  }, []);

  const updateSkillCategories = useCallback((nextCategories) => {
    dispatch({ type: 'SET_SKILL_CATEGORIES', payload: nextCategories });
    localStorage.setItem('assignly_skill_categories', JSON.stringify(nextCategories));
  }, []);

  const updateWorkingCalendar = useCallback((nextCalendar) => {
    dispatch({ type: 'SET_WORKING_CALENDAR', payload: nextCalendar });
    localStorage.setItem('assignly_working_calendar', JSON.stringify(nextCalendar));
  }, []);

  return (
    <AppContext.Provider value={{
      ...state,
      addTask, updateTask, updateTaskProgress,
      addTaskComment, reportTaskBlocker, submitTaskReview,
      assignTaskIndividual, assignTaskTeam, reassignTask,
      addReassignmentHistory, dismissRiskAlert,
      startTask, pauseTask, resumeTask,
      submitTaskForReview, approveTask, requestRevision,
      addEmployee, updateEmployeeProfile,
      addTeam, deleteTeam,
      addTeamMember, removeTeamMember, sendTeamChatMessage,
      updateSkillCategories, updateWorkingCalendar,
      calculateProjectProgress,
      addNotification, markNotificationRead, markAllNotificationsRead,
      getEmployeeById, getTaskById, getTeamById, getProjectById,
      getCurrentEmployeeId, getTasksByEmployee, getTasksByStatus, getTasksByTeam,
      getUnreadNotificationCount, searchAll,
      dispatch,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
