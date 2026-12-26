import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import {
  TASK_STATUS,
  USER_EMPLOYEE_MAP,
  ROLES,
  AVATAR_URLS,
  DEFAULT_SKILL_CATEGORIES,
  DEFAULT_WORKING_CALENDAR,
} from '../types/constants';
import { api, getToken } from '../services/api';

const AppContext = createContext(null);

// ─── Normalizers (Backend shape → existing frontend shape) ───

function normalizeTask(t) {
  if (!t) return t;
  return {
    ...t,
    assignedTo: t.assignedEmployeeId ?? t.assignedTo ?? null,
    taskType: t.type || t.taskType || 'Individual',
    aiAssignment: t.aiAssignment || {
      auto: Boolean(t.aiAuto),
      overridden: Boolean(t.aiOverridden),
      originalRecommendation: t.aiOriginalRecommendation || null,
      matchScore: t.matchScore || null,
    },
    timeTracking: {
      sessions: t.timeTracking?.sessions || [],
      totalWorkedMs: Number(t.workedMs ?? t.timeTracking?.totalWorkedMs ?? 0),
      isRunning: Boolean(t.isTimerRunning ?? t.timeTracking?.isRunning ?? false),
      lastResumedAt: t.activeTimerStartedAt ?? t.timeTracking?.lastResumedAt ?? null,
    },
    activityHistory: (t.activityHistory || []).map((a) => ({
      ...a,
      by: a.by ?? a.actor ?? a.actorUserId ?? 'system',
      at: a.at ?? a.timestamp ?? null,
    })),
    subtasks: t.subtasks || [],
    comments: t.comments || [],
    teamMembers: t.teamMembers || [],
    requiredSkills: t.requiredSkills || [],
  };
}

function normalizeTeam(t) {
  if (!t) return t;
  return {
    ...t,
    lead: t.leadEmployeeId ?? t.lead ?? null,
    members: t.memberIds ?? t.members ?? [],
  };
}

function normalizeNotification(n) {
  if (!n) return n;
  return {
    ...n,
    forEmployee: n.forEmployeeId ?? n.forEmployee ?? null,
  };
}

function normalizeChatMessage(m) {
  if (!m) return m;
  return {
    ...m,
    senderId: m.senderEmployeeId || m.senderUserId || m.senderId || null,
    avatar: m.senderAvatar ?? m.avatar ?? null,
    timestamp: m.createdAt ?? m.timestamp ?? new Date().toISOString(),
  };
}

function toTaskUpdatePayload(updates) {
  const payload = {};
  const directKeys = [
    'title',
    'description',
    'department',
    'priority',
    'status',
    'deadline',
    'estimatedHours',
    'progress',
    'requiredSkills',
    'assignedEmployeeId',
    'assignedTeamId',
    'teamLeadId',
    'aiOverridden',
    'subtasks',
    'teamMembers',
  ];

  for (const key of directKeys) {
    if (updates[key] !== undefined) {
      payload[key] = key === 'deadline' ? (updates[key] || null) : updates[key];
    }
  }

  if (updates.assignedTo !== undefined && payload.assignedEmployeeId === undefined) {
    payload.assignedEmployeeId = updates.assignedTo || null;
  }

  return payload;
}

function appReducer(state, action) {
  switch (action.type) {
    case 'RESET_ALL':
      return {
        ...initialState,
        skillCategories: state.skillCategories,
        workingCalendar: state.workingCalendar,
      };
    case 'SET_DATA_LOADING':
      return { ...state, dataLoading: action.payload };
    case 'SET_DATA_ERROR':
      return { ...state, dataError: action.payload, dataLoading: false };
    case 'SET_TASKS':
      return { ...state, tasks: action.payload };
    case 'ADD_TASK':
      return { ...state, tasks: [action.payload, ...state.tasks.filter(t => t.id !== action.payload.id)] };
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
  reassignmentHistory: [],
  dismissedRisks: [],
  dataLoading: false,
  dataError: null,
};

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const refreshData = useCallback(async () => {
    if (!getToken()) {
      dispatch({ type: 'RESET_ALL' });
      return;
    }

    dispatch({ type: 'SET_DATA_LOADING', payload: true });
    dispatch({ type: 'SET_DATA_ERROR', payload: null });

    try {
      const [tasks, employees, teams, projects, notifications, settings] = await Promise.all([
        api.get('/api/tasks'),
        api.get('/api/employees'),
        api.get('/api/teams'),
        api.get('/api/projects'),
        api.get('/api/notifications'),
        api.get('/api/settings').catch(() => ({})),
      ]);

      const normalizedTeams = (teams || []).map(normalizeTeam);
      const chatGroups = await Promise.all(
        normalizedTeams.map(t =>
          api.get(`/api/teams/${t.id}/messages`).catch(() => [])
        )
      );
      const allMessages = chatGroups
        .flat()
        .map(normalizeChatMessage)
        .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

      dispatch({ type: 'SET_TASKS', payload: (tasks || []).map(normalizeTask) });
      dispatch({ type: 'SET_EMPLOYEES', payload: employees || [] });
      dispatch({ type: 'SET_TEAMS', payload: normalizedTeams });
      dispatch({ type: 'SET_PROJECTS', payload: projects || [] });
      dispatch({ type: 'SET_NOTIFICATIONS', payload: (notifications || []).map(normalizeNotification) });
      dispatch({ type: 'SET_CHAT_MESSAGES', payload: allMessages });

      if (settings?.working_calendar) {
        dispatch({ type: 'SET_WORKING_CALENDAR', payload: settings.working_calendar });
      }
      dispatch({ type: 'SET_DATA_LOADING', payload: false });
    } catch (err) {
      console.error('Failed to load backend data:', err);
      dispatch({ type: 'SET_DATA_ERROR', payload: err.message || 'Failed to load data from server' });
    }
  }, []);

  useEffect(() => {
    refreshData();
    const handleAuthChange = () => refreshData();
    window.addEventListener('assignly:auth-change', handleAuthChange);
    return () => window.removeEventListener('assignly:auth-change', handleAuthChange);
  }, [refreshData]);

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
    const existing = state.tasks.find(t => t.id === taskId);
    if (!existing) return;
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        activityHistory: [...(existing.activityHistory || []), entry],
      },
    });
  }, [state.tasks]);

  // ─── Task CRUD ───

  const addTask = useCallback(async (task) => {
    const payload = {
      title: task.title,
      description: task.description || '',
      department: task.department || 'Engineering',
      priority: task.priority || 'Medium',
      deadline: task.deadline || null,
      estimatedHours: Number(task.estimatedHours) || 8,
      type: task.type || task.taskType || 'Individual',
      requiredSkills: task.requiredSkills || [],
      assignedEmployeeId: task.assignedEmployeeId ?? task.assignedTo ?? null,
      assignedTeamId: task.assignedTeamId || null,
      teamLeadId: task.teamLeadId || null,
      aiAuto: Boolean(task.aiAuto ?? task.aiAssignment?.auto),
      aiOriginalRecommendation:
        task.aiOriginalRecommendation ?? task.aiAssignment?.originalRecommendation ?? null,
      subtasks: (task.subtasks || []).map(s => ({
        id: s.id,
        title: s.title,
        completed: Boolean(s.completed),
      })),
      teamMembers: task.teamMembers || [],
    };

    const created = normalizeTask(await api.post('/api/tasks', payload));
    dispatch({ type: 'ADD_TASK', payload: created });
    return created;
  }, []);

  const updateTask = useCallback(async (taskId, updates) => {
    const prev = state.tasks.find(t => t.id === taskId);
    dispatch({ type: 'UPDATE_TASK', payload: { id: taskId, ...updates } });

    const payload = toTaskUpdatePayload(updates);
    if (Object.keys(payload).length === 0) return;

    try {
      const updated = normalizeTask(await api.patch(`/api/tasks/${taskId}`, payload));
      dispatch({ type: 'UPDATE_TASK', payload: updated });
      return updated;
    } catch (err) {
      console.error('updateTask failed:', err);
      if (prev) dispatch({ type: 'UPDATE_TASK', payload: prev });
      throw err;
    }
  }, [state.tasks]);

  const deleteTask = useCallback(async (taskId) => {
    await api.del(`/api/tasks/${taskId}`);
    dispatch({ type: 'DELETE_TASK', payload: taskId });
  }, []);

  // ─── Individual Assignment ───

  const assignTaskIndividual = useCallback(async (taskId, employeeId, aiData = {}) => {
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
        assignedEmployeeId: employeeId,
        status: TASK_STATUS.ASSIGNED,
        assignedAt: now,
        taskType: 'Individual',
        aiAssignment: {
          auto: aiData.auto !== false,
          overridden: Boolean(aiData.overridden),
          originalRecommendation: employeeId,
          matchScore: aiData.matchScore || null,
        },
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

    try {
      const updated = normalizeTask(
        await api.patch(`/api/tasks/${taskId}`, {
          assignedEmployeeId: employeeId,
          status: TASK_STATUS.ASSIGNED,
          aiOverridden: Boolean(aiData.overridden),
        })
      );
      dispatch({ type: 'UPDATE_TASK', payload: updated });
    } catch (err) {
      console.error('assignTaskIndividual failed:', err);
      dispatch({ type: 'UPDATE_TASK', payload: task });
    }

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

  const assignTaskTeam = useCallback(async (taskId, teamData) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date().toISOString();
    const teamMembers = teamData.members.map(m => ({
      employeeId: m.employeeId,
      role: m.role,
      progress: 0,
    }));

    // Only pass assignedTeamId if it matches an existing DB team id (FK constraint)
    const validTeamId =
      teamData.teamId && state.teams.some(t => t.id === teamData.teamId)
        ? teamData.teamId
        : null;

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.ASSIGNED,
        assignedAt: now,
        taskType: 'Team',
        assignedTeamId: validTeamId,
        teamLeadId: teamData.leadId || null,
        teamMembers,
      },
    });

    try {
      const updated = normalizeTask(
        await api.patch(`/api/tasks/${taskId}`, {
          status: TASK_STATUS.ASSIGNED,
          assignedTeamId: validTeamId,
          teamLeadId: teamData.leadId || null,
          teamMembers,
        })
      );
      dispatch({ type: 'UPDATE_TASK', payload: updated });
    } catch (err) {
      console.error('assignTaskTeam failed:', err);
      dispatch({ type: 'UPDATE_TASK', payload: task });
    }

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
  }, [state.tasks, state.employees, state.teams, addNotification]);

  // ─── Reassign Task ───

  const reassignTask = useCallback(async (taskId, newEmployeeId) => {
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
        assignedEmployeeId: newEmployeeId,
        assignedAt: now,
        aiAssignment: { ...task.aiAssignment, overridden: true },
      },
    });

    try {
      const updated = normalizeTask(
        await api.patch(`/api/tasks/${taskId}`, {
          assignedEmployeeId: newEmployeeId,
          aiOverridden: true,
        })
      );
      dispatch({ type: 'UPDATE_TASK', payload: updated });
    } catch (err) {
      console.error('reassignTask failed:', err);
      dispatch({ type: 'UPDATE_TASK', payload: task });
    }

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

  const startTask = useCallback(async (taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date().toISOString();
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.IN_PROGRESS,
        startedAt: task.startedAt || now,
        timeTracking: { ...task.timeTracking, isRunning: true, lastResumedAt: now },
      },
    });

    try {
      const updated = normalizeTask(
        await api.patch(`/api/tasks/${taskId}`, { status: TASK_STATUS.IN_PROGRESS })
      );
      dispatch({
        type: 'UPDATE_TASK',
        payload: {
          ...updated,
          timeTracking: { ...updated.timeTracking, isRunning: true, lastResumedAt: now },
        },
      });
    } catch (err) {
      console.error('startTask failed:', err);
    }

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
    const sessionDuration = Math.max(0, now.getTime() - lastResumed.getTime());

    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        timeTracking: {
          sessions: [
            ...(task.timeTracking.sessions || []),
            { startedAt: task.timeTracking.lastResumedAt, endedAt: now.toISOString(), durationMs: sessionDuration },
          ],
          totalWorkedMs: (task.timeTracking.totalWorkedMs || 0) + sessionDuration,
          isRunning: false,
          lastResumedAt: null,
        },
      },
    });
  }, [state.tasks]);

  const resumeTask = useCallback(async (taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date().toISOString();
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.IN_PROGRESS,
        timeTracking: { ...task.timeTracking, isRunning: true, lastResumedAt: now },
      },
    });

    try {
      await api.patch(`/api/tasks/${taskId}`, { status: TASK_STATUS.IN_PROGRESS });
    } catch (err) {
      console.error('resumeTask failed:', err);
    }
  }, [state.tasks]);

  const submitTaskForReview = useCallback(async (taskId) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const now = new Date();
    let timeTracking = { ...task.timeTracking };
    if (timeTracking.isRunning && timeTracking.lastResumedAt) {
      const sessionDuration = Math.max(0, now.getTime() - new Date(timeTracking.lastResumedAt).getTime());
      timeTracking = {
        sessions: [
          ...(timeTracking.sessions || []),
          { startedAt: timeTracking.lastResumedAt, endedAt: now.toISOString(), durationMs: sessionDuration },
        ],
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
      },
    });

    try {
      const updated = normalizeTask(
        await api.patch(`/api/tasks/${taskId}`, {
          status: TASK_STATUS.UNDER_REVIEW,
          progress: 100,
        })
      );
      dispatch({ type: 'UPDATE_TASK', payload: { ...updated, timeTracking } });
    } catch (err) {
      console.error('submitTaskForReview failed:', err);
    }

    addNotification({
      type: 'task_submitted',
      title: 'Task Submitted for Review',
      message: `"${task.title}" has been submitted for review`,
      link: `/manager/tasks/${taskId}`,
      forRole: 'manager',
    });
  }, [state.tasks, addNotification]);

  const approveTask = useCallback(async (taskId) => {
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
      },
    });

    try {
      const updated = normalizeTask(
        await api.patch(`/api/tasks/${taskId}`, {
          status: TASK_STATUS.COMPLETED,
          progress: 100,
        })
      );
      dispatch({ type: 'UPDATE_TASK', payload: updated });
    } catch (err) {
      console.error('approveTask failed:', err);
      dispatch({ type: 'UPDATE_TASK', payload: task });
      return;
    }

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

  const requestRevision = useCallback(async (taskId, notes = '') => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const nextProgress = Math.max(50, (task.progress || 100) - 20);
    dispatch({
      type: 'UPDATE_TASK',
      payload: {
        id: taskId,
        status: TASK_STATUS.IN_PROGRESS,
        reviewedAt: new Date().toISOString(),
        progress: nextProgress,
      },
    });

    try {
      const updated = normalizeTask(
        await api.patch(`/api/tasks/${taskId}`, {
          status: TASK_STATUS.IN_PROGRESS,
          progress: nextProgress,
        })
      );
      if (notes) {
        await api.post(`/api/tasks/${taskId}/comments`, {
          type: 'revision',
          text: `Revision requested: ${notes}`,
        }).catch(() => null);
      }
      dispatch({ type: 'UPDATE_TASK', payload: updated });
    } catch (err) {
      console.error('requestRevision failed:', err);
      dispatch({ type: 'UPDATE_TASK', payload: task });
    }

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

  const updateTaskProgress = useCallback(async (taskId, progress) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const clamped = Math.max(0, Math.min(100, Number(progress)));
    dispatch({ type: 'UPDATE_TASK', payload: { id: taskId, progress: clamped } });
    try {
      const updated = normalizeTask(await api.patch(`/api/tasks/${taskId}`, { progress: clamped }));
      dispatch({ type: 'UPDATE_TASK', payload: updated });
    } catch (err) {
      console.error('updateTaskProgress failed:', err);
      dispatch({ type: 'UPDATE_TASK', payload: task });
    }
  }, [state.tasks]);

  // ─── Team Group Chat (Live Neon DB) ───

  const sendTeamChatMessage = useCallback(async ({ teamId, text }) => {
    const saved = await api.post(`/api/teams/${teamId}/messages`, { text });
    const normalized = normalizeChatMessage(saved);
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: normalized });
    return normalized;
  }, []);

  // ─── Task Comments, Blockers & Reviews (Live Neon DB) ───

  const addTaskComment = useCallback(async (taskId, comment) => {
    const saved = await api.post(`/api/tasks/${taskId}/comments`, {
      text: comment.text,
      type: comment.type || 'comment',
    });
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
      dispatch({
        type: 'UPDATE_TASK',
        payload: { id: taskId, comments: [...(task.comments || []), saved] },
      });
    }
    return saved;
  }, [state.tasks]);

  const reportTaskBlocker = useCallback(async (taskId, reason) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    dispatch({
      type: 'UPDATE_TASK',
      payload: { id: taskId, status: TASK_STATUS.BLOCKED, blockerReason: reason },
    });

    try {
      await api.patch(`/api/tasks/${taskId}`, { status: TASK_STATUS.BLOCKED });
      await api.post(`/api/tasks/${taskId}/comments`, {
        type: 'blocker',
        text: `Blocker reported: ${reason}`,
      });
      const refreshed = normalizeTask(await api.get(`/api/tasks/${taskId}`));
      dispatch({ type: 'UPDATE_TASK', payload: { ...refreshed, blockerReason: reason } });
    } catch (err) {
      console.error('reportTaskBlocker failed:', err);
      dispatch({ type: 'UPDATE_TASK', payload: task });
    }

    addNotification({
      type: 'high_risk',
      title: 'Blocker Reported',
      message: `"${task.title}" is blocked: ${reason}`,
      link: `/tasks/${taskId}`,
      forRole: 'manager',
    });
  }, [state.tasks, addNotification]);

  const submitTaskReview = useCallback(async (taskId, feedback) => {
    const updated = normalizeTask(
      await api.post(`/api/tasks/${taskId}/feedback`, {
        quality: Number(feedback.quality),
        timeliness: Number(feedback.timeliness),
        actualHours: Number(feedback.actualHours || 0),
        notes: feedback.notes || '',
      })
    );
    dispatch({ type: 'UPDATE_TASK', payload: updated });
    return updated;
  }, []);

  // ─── Notifications (Live Neon DB reads) ───

  const markNotificationRead = useCallback((id) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id });
    if (id && !id.startsWith('n-')) {
      api.patch(`/api/notifications/${id}/read`, {}).catch(() => null);
    }
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' });
    api.post('/api/notifications/read-all', {}).catch(() => null);
  }, []);

  // ─── Admin / Secondary helpers (local until dedicated API routers are added) ───

  const addTeamMember = useCallback((memberData) => {
    const empId = memberData.id || `e${Date.now()}`;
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
      performance: {
        quality: memberData.performance || 85,
        timeliness: 85,
        reliability: 85,
        overall: memberData.performance || 85,
        rating: 4.5,
      },
      availability: memberData.availability || 100,
      experience: memberData.experience || 2,
      similarTasksCompleted: 0,
      leadershipScore: 60,
      status: 'active',
    };
    dispatch({ type: 'ADD_EMPLOYEE', payload: newEmp });
    const targetTeam = state.teams.find(t => t.id === newEmp.teamId);
    if (targetTeam) {
      dispatch({
        type: 'UPDATE_TEAM',
        payload: { ...targetTeam, members: [...new Set([...targetTeam.members, empId])] },
      });
    }
    return newEmp;
  }, [state.teams]);

  const removeTeamMember = useCallback((employeeId) => {
    const emp = state.employees.find(e => e.id === employeeId);
    if (!emp) return;
    dispatch({
      type: 'UPDATE_EMPLOYEE',
      payload: { id: employeeId, status: 'deactivated', activeTasks: 0, workload: 0 },
    });
    if (emp.teamId) {
      const team = state.teams.find(t => t.id === emp.teamId);
      if (team) {
        dispatch({
          type: 'UPDATE_TEAM',
          payload: { ...team, members: team.members.filter(m => m !== employeeId) },
        });
      }
    }
  }, [state.employees, state.teams]);

  const addReassignmentHistory = useCallback((entry) => {
    const item = { id: `rh-${Date.now()}`, date: new Date().toISOString(), ...entry };
    dispatch({ type: 'ADD_REASSIGNMENT_HISTORY', payload: item });
  }, []);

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
  }, []);

  const updateWorkingCalendar = useCallback((nextCalendar) => {
    dispatch({ type: 'SET_WORKING_CALENDAR', payload: nextCalendar });
    api.put('/api/settings/working_calendar', nextCalendar).catch((err) => {
      console.error('updateWorkingCalendar failed:', err);
    });
  }, []);

  // ─── Query Helpers ───

  const calculateProjectProgress = useCallback((projectId) => {
    const project = state.projects.find(p => p.id === projectId);
    if (!project) return 0;
    const projTasks = state.tasks.filter(t =>
      project.taskIds?.includes(t.id) || t.assignedProject === projectId
    );
    if (projTasks.length === 0) return project.progress || 0;
    return Math.round(projTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / projTasks.length);
  }, [state.projects, state.tasks]);

  const getEmployeeById = useCallback((id) => state.employees.find(e => e.id === id), [state.employees]);
  const getTaskById = useCallback((id) => state.tasks.find(t => t.id === id), [state.tasks]);
  const getTeamById = useCallback((id) => state.teams.find(t => t.id === id), [state.teams]);
  const getProjectById = useCallback((id) => state.projects.find(p => p.id === id), [state.projects]);

  const getCurrentEmployeeId = useCallback((userId) => {
    const emp = state.employees.find(e => e.userId === userId);
    return emp?.id || USER_EMPLOYEE_MAP[userId] || null;
  }, [state.employees]);

  const getTasksByEmployee = useCallback((empId) => {
    return state.tasks.filter(t =>
      t.assignedTo === empId ||
      (t.teamMembers && t.teamMembers.some(m => m.employeeId === empId))
    );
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

  return (
    <AppContext.Provider value={{
      ...state,
      refreshData,
      addTask, updateTask, deleteTask, updateTaskProgress,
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