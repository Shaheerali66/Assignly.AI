import {
  createContext,
  useContext,
  useReducer,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  TASK_STATUS,
  USER_EMPLOYEE_MAP,
  DEFAULT_WORKING_CALENDAR,
} from '../types/constants';
import { api, getToken } from '../services/api';
import {
  connectRealtime,
  disconnectRealtime,
  onRealtimeEvent,
} from '../services/realtime';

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

function mergeTask(prev, next) {
  const prevSessions = prev.timeTracking?.sessions || [];
  const nextSessions = next.timeTracking?.sessions || [];
  return {
    ...prev,
    ...next,
    timeTracking: {
      ...(prev.timeTracking || {}),
      ...(next.timeTracking || {}),
      sessions: nextSessions.length > 0 ? nextSessions : prevSessions,
    },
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

function normalizeReassignment(item) {
  if (!item) return item;
  return {
    ...item,
    date: item.date || item.createdAt || null,
  };
}

function buildSkillState(payload) {
  const rawCats = payload?.categories || [];
  const rawSkills = payload?.skills || [];
  const byCat = new Map();

  for (const c of rawCats) {
    byCat.set(c.id, {
      id: c.id,
      name: c.name,
      virtual: false,
      skills: [],
      skillItems: [],
    });
  }

  const uncategorized = [];
  for (const s of rawSkills) {
    if (s.categoryId && byCat.has(s.categoryId)) {
      const bucket = byCat.get(s.categoryId);
      bucket.skills.push(s.name);
      bucket.skillItems.push(s);
    } else {
      uncategorized.push(s);
    }
  }

  const skillCategories = Array.from(byCat.values());
  if (uncategorized.length > 0) {
    skillCategories.push({
      id: '__uncategorized__',
      name: 'Uncategorized',
      virtual: true,
      skills: uncategorized.map((s) => s.name),
      skillItems: uncategorized,
    });
  }

  return { skillCategories, skills: rawSkills };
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
      payload[key] = key === 'deadline' ? updates[key] || null : updates[key];
    }
  }

  if (updates.assignedTo !== undefined && payload.assignedEmployeeId === undefined) {
    payload.assignedEmployeeId = updates.assignedTo || null;
  }

  return payload;
}

function toEmployeeUpdatePayload(updates) {
  const payload = {};
  const allowed = [
    'name',
    'title',
    'department',
    'phone',
    'avatar',
    'teamId',
    'capacity',
    'workload',
    'availability',
    'experience',
    'leadershipScore',
    'leaveStatus',
    'status',
  ];
  for (const key of allowed) {
    if (updates[key] !== undefined) {
      payload[key] = updates[key];
    }
  }
  return payload;
}

function appReducer(state, action) {
  switch (action.type) {
    case 'RESET_ALL':
      return { ...initialState };
    case 'SET_DATA_LOADING':
      return { ...state, dataLoading: action.payload };
    case 'SET_DATA_ERROR':
      return { ...state, dataError: action.payload, dataLoading: false };

    case 'SET_TASKS':
      return { ...state, tasks: action.payload };
    case 'ADD_TASK':
      return {
        ...state,
        tasks: [action.payload, ...state.tasks.filter((t) => t.id !== action.payload.id)],
      };
    case 'UPSERT_TASK': {
      const exists = state.tasks.some((t) => t.id === action.payload.id);
      return {
        ...state,
        tasks: exists
          ? state.tasks.map((t) =>
            t.id === action.payload.id ? mergeTask(t, action.payload) : t
          )
          : [action.payload, ...state.tasks],
      };
    }
    case 'UPDATE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((t) =>
          t.id === action.payload.id ? mergeTask(t, action.payload) : t
        ),
      };
    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.payload) };
    case 'ADD_TASK_COMMENT': {
      const { taskId, comment } = action.payload;
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const existing = t.comments || [];
          if (existing.some((c) => c.id === comment.id)) return t;
          return { ...t, comments: [...existing, comment] };
        }),
      };
    }
    case 'TIMER_STARTED': {
      const { taskId, startedAt } = action.payload;
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            timeTracking: {
              ...(t.timeTracking || {}),
              isRunning: true,
              lastResumedAt: startedAt || new Date().toISOString(),
            },
          };
        }),
      };
    }
    case 'TIMER_STOPPED': {
      const { taskId, workedMs, durationMs } = action.payload;
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const prevTotal = Number(t.timeTracking?.totalWorkedMs || 0);
          return {
            ...t,
            timeTracking: {
              ...(t.timeTracking || {}),
              isRunning: false,
              lastResumedAt: null,
              totalWorkedMs:
                workedMs !== undefined && workedMs !== null
                  ? Number(workedMs)
                  : prevTotal + Number(durationMs || 0),
            },
          };
        }),
      };
    }
    case 'SET_TASK_TIME_SESSIONS': {
      const { taskId, workedMs, isTimerRunning, activeTimerStartedAt, sessions } =
        action.payload;
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            timeTracking: {
              sessions: sessions || [],
              totalWorkedMs: Number(workedMs ?? t.timeTracking?.totalWorkedMs ?? 0),
              isRunning: Boolean(isTimerRunning),
              lastResumedAt: activeTimerStartedAt || null,
            },
          };
        }),
      };
    }

    case 'SET_EMPLOYEES':
      return { ...state, employees: action.payload };
    case 'ADD_EMPLOYEE':
      return {
        ...state,
        employees: [
          ...state.employees.filter((e) => e.id !== action.payload.id),
          action.payload,
        ],
      };
    case 'UPDATE_EMPLOYEE':
      return {
        ...state,
        employees: state.employees.map((e) =>
          e.id === action.payload.id ? { ...e, ...action.payload } : e
        ),
      };

    case 'SET_TEAMS':
      return { ...state, teams: action.payload };
    case 'ADD_TEAM':
      return {
        ...state,
        teams: [...state.teams.filter((t) => t.id !== action.payload.id), action.payload],
      };
    case 'UPSERT_TEAM': {
      const exists = state.teams.some((t) => t.id === action.payload.id);
      return {
        ...state,
        teams: exists
          ? state.teams.map((t) =>
            t.id === action.payload.id ? { ...t, ...action.payload } : t
          )
          : [...state.teams, action.payload],
      };
    }
    case 'UPDATE_TEAM':
      return {
        ...state,
        teams: state.teams.map((t) =>
          t.id === action.payload.id ? { ...t, ...action.payload } : t
        ),
      };
    case 'DELETE_TEAM':
      return { ...state, teams: state.teams.filter((t) => t.id !== action.payload) };

    case 'SET_SKILL_STATE':
      return {
        ...state,
        skillCategories: action.payload.skillCategories,
        skills: action.payload.skills,
      };
    case 'SET_SKILL_CATEGORIES':
      return { ...state, skillCategories: action.payload };
    case 'SET_WORKING_CALENDAR':
      return { ...state, workingCalendar: action.payload };

    case 'SET_REASSIGNMENT_HISTORY':
      return { ...state, reassignmentHistory: action.payload };
    case 'UPSERT_REASSIGNMENT': {
      const exists = state.reassignmentHistory.some((r) => r.id === action.payload.id);
      return {
        ...state,
        reassignmentHistory: exists
          ? state.reassignmentHistory.map((r) =>
            r.id === action.payload.id ? { ...r, ...action.payload } : r
          )
          : [action.payload, ...state.reassignmentHistory],
      };
    }

    case 'SET_DISMISSED_RISKS':
      return { ...state, dismissedRisks: action.payload };
    case 'DISMISS_RISK':
      return state.dismissedRisks.includes(action.payload)
        ? state
        : { ...state, dismissedRisks: [...state.dismissedRisks, action.payload] };
    case 'RESTORE_RISK':
      return {
        ...state,
        dismissedRisks: state.dismissedRisks.filter((id) => id !== action.payload),
      };

    case 'SET_LEAVES':
      return { ...state, leaves: action.payload };
    case 'UPSERT_LEAVE': {
      const exists = state.leaves.some((l) => l.id === action.payload.id);
      return {
        ...state,
        leaves: exists
          ? state.leaves.map((l) =>
            l.id === action.payload.id ? { ...l, ...action.payload } : l
          )
          : [action.payload, ...state.leaves],
      };
    }
    case 'DELETE_LEAVE':
      return {
        ...state,
        leaves: state.leaves.filter((l) => l.id !== action.payload),
      };

    case 'SET_PROJECTS':
      return { ...state, projects: action.payload };
    case 'UPSERT_PROJECT': {
      const exists = state.projects.some((p) => p.id === action.payload.id);
      return {
        ...state,
        projects: exists
          ? state.projects.map((p) =>
            p.id === action.payload.id ? { ...p, ...action.payload } : p
          )
          : [action.payload, ...state.projects],
      };
    }
    case 'DELETE_PROJECT':
      return {
        ...state,
        projects: state.projects.filter((p) => p.id !== action.payload),
      };

    case 'SET_NOTIFICATIONS':
      return { ...state, notifications: action.payload };
    case 'ADD_NOTIFICATION':
      return {
        ...state,
        notifications: [
          action.payload,
          ...state.notifications.filter((n) => n.id !== action.payload.id),
        ],
      };
    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.payload ? { ...n, read: true } : n
        ),
      };
    case 'MARK_ALL_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };

    case 'SET_CHAT_MESSAGES':
      return { ...state, teamChatMessages: action.payload };
    case 'ADD_CHAT_MESSAGE':
      if (state.teamChatMessages.some((m) => m.id === action.payload.id)) {
        return state;
      }
      return {
        ...state,
        teamChatMessages: [...state.teamChatMessages, action.payload],
      };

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
  skills: [],
  skillCategories: [],
  workingCalendar: DEFAULT_WORKING_CALENDAR,
  reassignmentHistory: [],
  dismissedRisks: [],
  leaves: [],
  dataLoading: false,
  dataError: null,
};

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const lastReassignmentRef = useRef(null);

  const refreshSkills = useCallback(async () => {
    if (!getToken()) return null;
    const payload = await api.get('/api/skills');
    const skillState = buildSkillState(payload);
    dispatch({ type: 'SET_SKILL_STATE', payload: skillState });
    return skillState;
  }, []);

  const refreshEmployeesAndTeams = useCallback(async () => {
    if (!getToken()) return;
    const [employees, teams] = await Promise.all([
      api.get('/api/employees'),
      api.get('/api/teams'),
    ]);
    dispatch({ type: 'SET_EMPLOYEES', payload: employees || [] });
    dispatch({ type: 'SET_TEAMS', payload: (teams || []).map(normalizeTeam) });
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getToken()) return;
    const notifications = await api.get('/api/notifications');
    dispatch({
      type: 'SET_NOTIFICATIONS',
      payload: (notifications || []).map(normalizeNotification),
    });
  }, []);

  const refreshLeaves = useCallback(async () => {
    if (!getToken()) return [];
    const leaves = await api.get('/api/leaves');
    dispatch({ type: 'SET_LEAVES', payload: leaves || [] });
    return leaves || [];
  }, []);

  const refreshReassignments = useCallback(async () => {
    if (!getToken()) return [];
    const items = await api.get('/api/reassignments');
    const normalized = (items || []).map(normalizeReassignment);
    dispatch({ type: 'SET_REASSIGNMENT_HISTORY', payload: normalized });
    return normalized;
  }, []);

  const refreshRiskDismissals = useCallback(async () => {
    if (!getToken()) return [];
    const items = await api.get('/api/risk-dismissals');
    const ids = (items || [])
      .map((r) => (typeof r === 'string' ? r : r.taskId ?? r.id))
      .filter(Boolean);
    dispatch({ type: 'SET_DISMISSED_RISKS', payload: ids });
    return ids;
  }, []);

  const refreshData = useCallback(async () => {
    if (!getToken()) {
      dispatch({ type: 'RESET_ALL' });
      return;
    }

    dispatch({ type: 'SET_DATA_LOADING', payload: true });
    dispatch({ type: 'SET_DATA_ERROR', payload: null });

    try {
      const [
        tasks,
        employees,
        teams,
        projects,
        notifications,
        settings,
        skillsPayload,
        reassignments,
        riskDismissals,
        leaves,
      ] = await Promise.all([
        api.get('/api/tasks'),
        api.get('/api/employees'),
        api.get('/api/teams'),
        api.get('/api/projects'),
        api.get('/api/notifications'),
        api.get('/api/settings').catch(() => ({})),
        api.get('/api/skills').catch(() => null),
        api.get('/api/reassignments').catch(() => []),
        api.get('/api/risk-dismissals').catch(() => []),
        api.get('/api/leaves').catch(() => []),
      ]);

      const normalizedTeams = (teams || []).map(normalizeTeam);
      const chatGroups = await Promise.all(
        normalizedTeams.map((t) =>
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
      dispatch({
        type: 'SET_NOTIFICATIONS',
        payload: (notifications || []).map(normalizeNotification),
      });
      dispatch({ type: 'SET_CHAT_MESSAGES', payload: allMessages });

      if (skillsPayload) {
        dispatch({
          type: 'SET_SKILL_STATE',
          payload: buildSkillState(skillsPayload),
        });
      }
      dispatch({
        type: 'SET_REASSIGNMENT_HISTORY',
        payload: (reassignments || []).map(normalizeReassignment),
      });
      dispatch({
        type: 'SET_DISMISSED_RISKS',
        payload: (riskDismissals || [])
          .map((r) => (typeof r === 'string' ? r : r.taskId ?? r.id))
          .filter(Boolean),
      });
      dispatch({ type: 'SET_LEAVES', payload: leaves || [] });

      if (settings?.working_calendar) {
        dispatch({
          type: 'SET_WORKING_CALENDAR',
          payload: settings.working_calendar,
        });
      }
      dispatch({ type: 'SET_DATA_LOADING', payload: false });
    } catch (err) {
      console.error('Failed to load backend data:', err);
      dispatch({
        type: 'SET_DATA_ERROR',
        payload: err.message || 'Failed to load data from server',
      });
    }
  }, []);

  useEffect(() => {
    const syncConnection = () => {
      const token = getToken();
      if (token) {
        connectRealtime(token);
      } else {
        disconnectRealtime();
      }
    };

    refreshData();
    syncConnection();

    const unsubscribe = onRealtimeEvent((event, data) => {
      if (!data && event !== 'skills.updated') return;

      switch (event) {
        case 'task.created':
          dispatch({ type: 'ADD_TASK', payload: normalizeTask(data) });
          break;
        case 'task.updated':
          dispatch({ type: 'UPSERT_TASK', payload: normalizeTask(data) });
          break;
        case 'task.deleted':
          if (data?.id) dispatch({ type: 'DELETE_TASK', payload: data.id });
          break;
        case 'task.comment_added':
          if (data?.taskId) {
            dispatch({
              type: 'ADD_TASK_COMMENT',
              payload: { taskId: data.taskId, comment: data },
            });
          }
          break;

        case 'timer.started':
          if (data?.taskId) {
            dispatch({ type: 'TIMER_STARTED', payload: data });
          }
          break;
        case 'timer.stopped':
          if (data?.taskId) {
            dispatch({ type: 'TIMER_STOPPED', payload: data });
          }
          break;

        case 'leave.created':
          dispatch({ type: 'UPSERT_LEAVE', payload: data });
          refreshNotifications().catch(() => null);
          break;
        case 'leave.updated':
          dispatch({ type: 'UPSERT_LEAVE', payload: data });
          refreshNotifications().catch(() => null);
          break;
        case 'leave.deleted':
          if (data?.id) dispatch({ type: 'DELETE_LEAVE', payload: data.id });
          refreshEmployeesAndTeams().catch(() => null);
          break;

        case 'reassignment.created':
          dispatch({
            type: 'UPSERT_REASSIGNMENT',
            payload: normalizeReassignment(data),
          });
          refreshNotifications().catch(() => null);
          break;
        case 'reassignment.updated':
          dispatch({
            type: 'UPSERT_REASSIGNMENT',
            payload: normalizeReassignment(data),
          });
          if (data?.status === 'completed') {
            refreshEmployeesAndTeams().catch(() => null);
          }
          refreshNotifications().catch(() => null);
          break;

        case 'risk.dismissed':
          if (data?.taskId) {
            dispatch({ type: 'DISMISS_RISK', payload: data.taskId });
          }
          break;
        case 'risk.restored':
          if (data?.taskId) {
            dispatch({ type: 'RESTORE_RISK', payload: data.taskId });
          }
          break;

        case 'notification.created':
          refreshNotifications().catch(() => null);
          break;
        case 'team_message.created':
          dispatch({
            type: 'ADD_CHAT_MESSAGE',
            payload: normalizeChatMessage(data),
          });
          break;
        case 'settings.updated':
          if (data?.key === 'working_calendar' && data?.value) {
            dispatch({ type: 'SET_WORKING_CALENDAR', payload: data.value });
          }
          break;
        case 'employee.created':
        case 'employee.updated':
        case 'employee.deleted':
          refreshEmployeesAndTeams().catch(() => null);
          break;
        case 'team.created':
          dispatch({ type: 'ADD_TEAM', payload: normalizeTeam(data) });
          break;
        case 'team.updated':
          dispatch({ type: 'UPSERT_TEAM', payload: normalizeTeam(data) });
          break;
        case 'team.deleted':
          if (data?.id) dispatch({ type: 'DELETE_TEAM', payload: data.id });
          break;
        case 'skills.updated':
          refreshSkills().catch(() => null);
          break;
        case 'project.created':
        case 'project.updated':
          dispatch({ type: 'UPSERT_PROJECT', payload: data });
          break;
        case 'project.deleted':
          if (data?.id) dispatch({ type: 'DELETE_PROJECT', payload: data.id });
          break;
        default:
          break;
      }
    });

    const handleAuthChange = () => {
      refreshData();
      syncConnection();
    };

    window.addEventListener('assignly:auth-change', handleAuthChange);
    return () => {
      unsubscribe();
      window.removeEventListener('assignly:auth-change', handleAuthChange);
      disconnectRealtime();
    };
  }, [
    refreshData,
    refreshEmployeesAndTeams,
    refreshNotifications,
    refreshSkills,
  ]);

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

  const addActivityToTask = useCallback(
    (taskId, action, by, details) => {
      const entry = { action, by, at: new Date().toISOString(), details };
      const existing = state.tasks.find((t) => t.id === taskId);
      if (!existing) return;
      dispatch({
        type: 'UPDATE_TASK',
        payload: {
          id: taskId,
          activityHistory: [...(existing.activityHistory || []), entry],
        },
      });
    },
    [state.tasks]
  );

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
        task.aiOriginalRecommendation ??
        task.aiAssignment?.originalRecommendation ??
        null,
      subtasks: (task.subtasks || []).map((s) => ({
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

  const updateTask = useCallback(
    async (taskId, updates) => {
      const prev = state.tasks.find((t) => t.id === taskId);
      dispatch({ type: 'UPDATE_TASK', payload: { id: taskId, ...updates } });

      const payload = toTaskUpdatePayload(updates);
      if (Object.keys(payload).length === 0) return;

      try {
        const updated = normalizeTask(
          await api.patch(`/api/tasks/${taskId}`, payload)
        );
        dispatch({ type: 'UPSERT_TASK', payload: updated });
        return updated;
      } catch (err) {
        console.error('updateTask failed:', err);
        if (prev) dispatch({ type: 'UPDATE_TASK', payload: prev });
        throw err;
      }
    },
    [state.tasks]
  );

  const deleteTask = useCallback(async (taskId) => {
    await api.del(`/api/tasks/${taskId}`);
    dispatch({ type: 'DELETE_TASK', payload: taskId });
  }, []);

  // ─── Individual Assignment ───

  const assignTaskIndividual = useCallback(
    async (taskId, employeeId, aiData = {}) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const emp = state.employees.find((e) => e.id === employeeId);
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

      const workloadIncrease = Math.min(
        25,
        Math.round(((task.estimatedHours || 8) / emp.capacity) * 100)
      );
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
        dispatch({ type: 'UPSERT_TASK', payload: updated });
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
    },
    [state.tasks, state.employees, addNotification]
  );

  // ─── Team Assignment ───

  const assignTaskTeam = useCallback(
    async (taskId, teamData) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return;

      const now = new Date().toISOString();
      const teamMembers = teamData.members.map((m) => ({
        employeeId: m.employeeId,
        role: m.role,
        progress: 0,
      }));

      const validTeamId =
        teamData.teamId && state.teams.some((t) => t.id === teamData.teamId)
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
        dispatch({ type: 'UPSERT_TASK', payload: updated });
      } catch (err) {
        console.error('assignTaskTeam failed:', err);
        dispatch({ type: 'UPDATE_TASK', payload: task });
      }

      for (const member of teamData.members) {
        const emp = state.employees.find((e) => e.id === member.employeeId);
        if (emp) {
          const workloadIncrease = Math.min(
            15,
            Math.round(
              ((task.estimatedHours || 8) / teamMembers.length / emp.capacity) * 100
            )
          );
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
    },
    [state.tasks, state.employees, state.teams, addNotification]
  );

  // ─── Reassignments & Approvals (Live Neon DB) ───

  const createReassignmentRequest = useCallback(
    async ({ taskId, toEmployeeId, reason = '' }) => {
      const created = normalizeReassignment(
        await api.post('/api/reassignments', {
          taskId,
          toEmployeeId,
          reason: (reason || '').trim(),
        })
      );

      lastReassignmentRef.current = {
        taskId,
        toEmployeeId,
        item: created,
        at: Date.now(),
      };
      dispatch({ type: 'UPSERT_REASSIGNMENT', payload: created });

      if (created.status === 'completed') {
        const refreshed = normalizeTask(await api.get(`/api/tasks/${taskId}`));
        dispatch({ type: 'UPSERT_TASK', payload: refreshed });
        refreshEmployeesAndTeams().catch(() => null);
      }
      refreshNotifications().catch(() => null);
      return created;
    },
    [refreshEmployeesAndTeams, refreshNotifications]
  );

  const reassignTask = useCallback(
    async (taskId, newEmployeeId, reason = '') => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return null;
      return createReassignmentRequest({
        taskId,
        toEmployeeId: newEmployeeId,
        reason,
      });
    },
    [state.tasks, createReassignmentRequest]
  );

  const reviewReassignment = useCallback(
    async (reassignId, nextStatus) => {
      const updated = normalizeReassignment(
        await api.patch(`/api/reassignments/${reassignId}`, {
          status: nextStatus,
        })
      );
      dispatch({ type: 'UPSERT_REASSIGNMENT', payload: updated });

      if (updated.status === 'completed' && updated.taskId) {
        const refreshed = normalizeTask(
          await api.get(`/api/tasks/${updated.taskId}`)
        );
        dispatch({ type: 'UPSERT_TASK', payload: refreshed });
        refreshEmployeesAndTeams().catch(() => null);
      }
      refreshNotifications().catch(() => null);
      return updated;
    },
    [refreshEmployeesAndTeams, refreshNotifications]
  );

  const addReassignmentHistory = useCallback(
    async (entry) => {
      const taskId = entry?.taskId;
      const toEmployeeId =
        entry?.toEmployeeId ?? entry?.to ?? entry?.newEmployeeId;
      const reason = entry?.reason || '';

      if (!taskId || !toEmployeeId) {
        console.warn('addReassignmentHistory called without taskId/toEmployeeId');
        return null;
      }

      // Guard against legacy pages calling reassignTask() + addReassignmentHistory() back-to-back
      const last = lastReassignmentRef.current;
      if (
        last &&
        last.taskId === taskId &&
        last.toEmployeeId === toEmployeeId &&
        Date.now() - last.at < 5000
      ) {
        return last.item;
      }

      try {
        return await createReassignmentRequest({ taskId, toEmployeeId, reason });
      } catch (err) {
        if (err.status === 400 && /already assigned/i.test(err.message || '')) {
          return refreshReassignments();
        }
        throw err;
      }
    },
    [createReassignmentRequest, refreshReassignments]
  );

  // ─── Leave Requests (Live Neon DB) ───

  const createLeaveRequest = useCallback(
    async ({ employeeId, startDate, endDate, leaveType = 'Casual', reason = '' }) => {
      const body = {
        startDate,
        endDate,
        leaveType: leaveType || 'Casual',
        reason: (reason || '').trim(),
      };
      if (employeeId) body.employeeId = employeeId;

      const created = await api.post('/api/leaves', body);
      dispatch({ type: 'UPSERT_LEAVE', payload: created });
      refreshNotifications().catch(() => null);
      return created;
    },
    [refreshNotifications]
  );

  const reviewLeaveRequest = useCallback(
    async (leaveId, nextStatus) => {
      const updated = await api.patch(`/api/leaves/${leaveId}`, {
        status: nextStatus,
      });
      dispatch({ type: 'UPSERT_LEAVE', payload: updated });
      refreshEmployeesAndTeams().catch(() => null);
      refreshNotifications().catch(() => null);
      return updated;
    },
    [refreshEmployeesAndTeams, refreshNotifications]
  );

  const deleteLeaveRequest = useCallback(
    async (leaveId) => {
      const res = await api.del(`/api/leaves/${leaveId}`);
      dispatch({ type: 'DELETE_LEAVE', payload: leaveId });
      refreshEmployeesAndTeams().catch(() => null);
      return res;
    },
    [refreshEmployeesAndTeams]
  );

  // ─── Risk Dismissals (Live Neon DB, Per User) ───

  const dismissRiskAlert = useCallback(async (taskId) => {
    dispatch({ type: 'DISMISS_RISK', payload: taskId });
    try {
      await api.post(`/api/risk-dismissals/${taskId}`, {});
    } catch (err) {
      console.error('dismissRiskAlert failed:', err);
      dispatch({ type: 'RESTORE_RISK', payload: taskId });
      throw err;
    }
  }, []);

  const restoreRiskAlert = useCallback(async (taskId) => {
    dispatch({ type: 'RESTORE_RISK', payload: taskId });
    try {
      await api.del(`/api/risk-dismissals/${taskId}`);
    } catch (err) {
      console.error('restoreRiskAlert failed:', err);
      dispatch({ type: 'DISMISS_RISK', payload: taskId });
      throw err;
    }
  }, []);

  // ─── Task Status & Live Timer Actions (Neon DB) ───

  const getTaskTimeSessions = useCallback(async (taskId) => {
    const data = await api.get(`/api/tasks/${taskId}/time-sessions`);
    dispatch({ type: 'SET_TASK_TIME_SESSIONS', payload: data });
    return data;
  }, []);

  const startTask = useCallback(
    async (taskId) => {
      const task = state.tasks.find((t) => t.id === taskId);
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
        // /timer/start already transitions To Do / Assigned -> In Progress
        if (
          task.status !== TASK_STATUS.IN_PROGRESS &&
          task.status !== TASK_STATUS.TO_DO &&
          task.status !== TASK_STATUS.ASSIGNED
        ) {
          await api.patch(`/api/tasks/${taskId}`, { status: TASK_STATUS.IN_PROGRESS });
        }
        if (!task.timeTracking?.isRunning) {
          await api.post(`/api/tasks/${taskId}/timer/start`, {}).catch((err) => {
            if (err.status !== 409) throw err;
          });
        }
        const refreshed = normalizeTask(await api.get(`/api/tasks/${taskId}`));
        dispatch({ type: 'UPSERT_TASK', payload: refreshed });
      } catch (err) {
        console.error('startTask failed:', err);
        dispatch({ type: 'UPDATE_TASK', payload: task });
      }

      addNotification({
        type: 'task_started',
        title: 'Task Started',
        message: `"${task.title}" has been started`,
        link: `/manager/tasks/${taskId}`,
        forRole: 'manager',
      });
    },
    [state.tasks, addNotification]
  );

  const pauseTask = useCallback(
    async (taskId) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return;

      const now = new Date();
      const lastResumed = task.timeTracking?.lastResumedAt
        ? new Date(task.timeTracking.lastResumedAt)
        : now;
      const sessionDuration = Math.max(0, now.getTime() - lastResumed.getTime());

      dispatch({
        type: 'UPDATE_TASK',
        payload: {
          id: taskId,
          timeTracking: {
            sessions: [
              ...(task.timeTracking?.sessions || []),
              {
                startedAt: task.timeTracking?.lastResumedAt || now.toISOString(),
                endedAt: now.toISOString(),
                durationMs: sessionDuration,
              },
            ],
            totalWorkedMs: (task.timeTracking?.totalWorkedMs || 0) + sessionDuration,
            isRunning: false,
            lastResumedAt: null,
          },
        },
      });

      try {
        await api.post(`/api/tasks/${taskId}/timer/stop`, {});
        const refreshed = normalizeTask(await api.get(`/api/tasks/${taskId}`));
        dispatch({ type: 'UPSERT_TASK', payload: refreshed });
      } catch (err) {
        if (err.status === 404) {
          const refreshed = normalizeTask(await api.get(`/api/tasks/${taskId}`));
          dispatch({ type: 'UPSERT_TASK', payload: refreshed });
          return;
        }
        console.error('pauseTask failed:', err);
        dispatch({ type: 'UPDATE_TASK', payload: task });
      }
    },
    [state.tasks]
  );

  const resumeTask = useCallback(
    async (taskId) => {
      const task = state.tasks.find((t) => t.id === taskId);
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
        if (
          task.status !== TASK_STATUS.IN_PROGRESS &&
          task.status !== TASK_STATUS.TO_DO &&
          task.status !== TASK_STATUS.ASSIGNED
        ) {
          await api.patch(`/api/tasks/${taskId}`, { status: TASK_STATUS.IN_PROGRESS });
        }
        if (!task.timeTracking?.isRunning) {
          await api.post(`/api/tasks/${taskId}/timer/start`, {}).catch((err) => {
            if (err.status !== 409) throw err;
          });
        }
        const refreshed = normalizeTask(await api.get(`/api/tasks/${taskId}`));
        dispatch({ type: 'UPSERT_TASK', payload: refreshed });
      } catch (err) {
        console.error('resumeTask failed:', err);
        dispatch({ type: 'UPDATE_TASK', payload: task });
      }
    },
    [state.tasks]
  );

  const submitTaskForReview = useCallback(
    async (taskId) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return;

      const now = new Date();
      let timeTracking = { ...task.timeTracking };
      if (timeTracking.isRunning && timeTracking.lastResumedAt) {
        const sessionDuration = Math.max(
          0,
          now.getTime() - new Date(timeTracking.lastResumedAt).getTime()
        );
        timeTracking = {
          sessions: [
            ...(timeTracking.sessions || []),
            {
              startedAt: timeTracking.lastResumedAt,
              endedAt: now.toISOString(),
              durationMs: sessionDuration,
            },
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
        if (task.timeTracking?.isRunning) {
          await api.post(`/api/tasks/${taskId}/timer/stop`, {}).catch(() => null);
        }
        const updated = normalizeTask(
          await api.patch(`/api/tasks/${taskId}`, {
            status: TASK_STATUS.UNDER_REVIEW,
            progress: 100,
          })
        );
        dispatch({ type: 'UPSERT_TASK', payload: updated });
      } catch (err) {
        console.error('submitTaskForReview failed:', err);
        dispatch({ type: 'UPDATE_TASK', payload: task });
      }

      addNotification({
        type: 'task_submitted',
        title: 'Task Submitted for Review',
        message: `"${task.title}" has been submitted for review`,
        link: `/manager/tasks/${taskId}`,
        forRole: 'manager',
      });
    },
    [state.tasks, addNotification]
  );

  const approveTask = useCallback(
    async (taskId) => {
      const task = state.tasks.find((t) => t.id === taskId);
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
        dispatch({ type: 'UPSERT_TASK', payload: updated });
      } catch (err) {
        console.error('approveTask failed:', err);
        dispatch({ type: 'UPDATE_TASK', payload: task });
        return;
      }

      if (task.assignedTo) {
        const emp = state.employees.find((e) => e.id === task.assignedTo);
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
    },
    [state.tasks, state.employees, addNotification]
  );

  const requestRevision = useCallback(
    async (taskId, notes = '') => {
      const task = state.tasks.find((t) => t.id === taskId);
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
          await api
            .post(`/api/tasks/${taskId}/comments`, {
              type: 'revision',
              text: `Revision requested: ${notes}`,
            })
            .catch(() => null);
        }
        dispatch({ type: 'UPSERT_TASK', payload: updated });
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
    },
    [state.tasks, addNotification]
  );

  // ─── Progress Update ───

  const updateTaskProgress = useCallback(
    async (taskId, progress) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return;
      const clamped = Math.max(0, Math.min(100, Number(progress)));
      dispatch({ type: 'UPDATE_TASK', payload: { id: taskId, progress: clamped } });
      try {
        const updated = normalizeTask(
          await api.patch(`/api/tasks/${taskId}`, { progress: clamped })
        );
        dispatch({ type: 'UPSERT_TASK', payload: updated });
      } catch (err) {
        console.error('updateTaskProgress failed:', err);
        dispatch({ type: 'UPDATE_TASK', payload: task });
      }
    },
    [state.tasks]
  );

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
    dispatch({ type: 'ADD_TASK_COMMENT', payload: { taskId, comment: saved } });
    return saved;
  }, []);

  const reportTaskBlocker = useCallback(
    async (taskId, reason) => {
      const task = state.tasks.find((t) => t.id === taskId);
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
        dispatch({
          type: 'UPSERT_TASK',
          payload: { ...refreshed, blockerReason: reason },
        });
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
    },
    [state.tasks, addNotification]
  );

  const submitTaskReview = useCallback(async (taskId, feedback) => {
    const quality = Number(feedback.quality);
    const timelinessRaw = feedback.timeliness ?? feedback.quality;
    const updated = normalizeTask(
      await api.post(`/api/tasks/${taskId}/feedback`, {
        quality,
        timeliness: Number.isFinite(Number(timelinessRaw))
          ? Number(timelinessRaw)
          : quality,
        actualHours: Number(feedback.actualHours || 0),
        notes: feedback.notes || '',
      })
    );
    dispatch({ type: 'UPSERT_TASK', payload: updated });
    return updated;
  }, []);

  // ─── Notifications ───

  const markNotificationRead = useCallback((id) => {
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id });
    if (id && (typeof id !== 'string' || !id.startsWith('n-'))) {
      api.patch(`/api/notifications/${id}/read`, {}).catch((err) => {
        console.error('markNotificationRead failed:', err);
      });
    }
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' });
    api.post('/api/notifications/read-all', {}).catch(() => null);
  }, []);

  // ─── Employees & Teams CRUD (Live Neon DB) ───

  const addEmployee = useCallback(
    async (empData) => {
      if (!empData?.password || empData.password.length < 6) {
        throw new Error(
          'A password of at least 6 characters is required to create an employee account.'
        );
      }
      const createdUser = await api.post('/api/users', {
        name: empData.name,
        email: empData.email,
        username: empData.username || undefined,
        password: empData.password,
        role: empData.role || 'employee',
        title: empData.title || 'Software Engineer',
        department: empData.department || 'Engineering',
        phone: empData.phone || undefined,
        avatar: empData.avatar || undefined,
        status: empData.status || 'active',
        teamId: empData.teamId || null,
        capacity: Number(empData.capacity) || 40,
        experience: Number(empData.experience) || 1,
      });
      await refreshEmployeesAndTeams();
      return createdUser;
    },
    [refreshEmployeesAndTeams]
  );

  const updateEmployeeProfile = useCallback(async (empId, updates) => {
    const payload = toEmployeeUpdatePayload(updates);
    if (Object.keys(payload).length === 0) return null;
    const updated = await api.patch(`/api/employees/${empId}`, payload);
    dispatch({ type: 'UPDATE_EMPLOYEE', payload: updated });
    return updated;
  }, []);

  const addTeam = useCallback(async (teamData) => {
    const created = normalizeTeam(
      await api.post('/api/teams', {
        name: teamData.name,
        department: teamData.department || 'Engineering',
        leadEmployeeId: teamData.leadEmployeeId ?? teamData.lead ?? null,
        memberIds: teamData.memberIds ?? teamData.members ?? [],
      })
    );
    dispatch({ type: 'ADD_TEAM', payload: created });
    return created;
  }, []);

  const updateTeam = useCallback(async (teamId, updates) => {
    const updated = normalizeTeam(await api.patch(`/api/teams/${teamId}`, updates));
    dispatch({ type: 'UPSERT_TEAM', payload: updated });
    return updated;
  }, []);

  const deleteTeam = useCallback(async (teamId) => {
    await api.del(`/api/teams/${teamId}`);
    dispatch({ type: 'DELETE_TEAM', payload: teamId });
  }, []);

  const addTeamMember = useCallback(
    async (arg1, arg2) => {
      if (typeof arg1 === 'string' && typeof arg2 === 'string') {
        const updatedTeam = normalizeTeam(
          await api.post(`/api/teams/${arg1}/members`, { employeeId: arg2 })
        );
        dispatch({ type: 'UPSERT_TEAM', payload: updatedTeam });
        await refreshEmployeesAndTeams();
        return updatedTeam;
      }
      if (arg1?.teamId && arg1?.employeeId && !arg1?.email) {
        const updatedTeam = normalizeTeam(
          await api.post(`/api/teams/${arg1.teamId}/members`, {
            employeeId: arg1.employeeId,
          })
        );
        dispatch({ type: 'UPSERT_TEAM', payload: updatedTeam });
        await refreshEmployeesAndTeams();
        return updatedTeam;
      }
      return addEmployee(arg1);
    },
    [addEmployee, refreshEmployeesAndTeams]
  );

  const removeTeamMember = useCallback(
    async (employeeId, teamIdArg = null) => {
      const emp = state.employees.find((e) => e.id === employeeId);
      const targetTeamId = teamIdArg || emp?.teamId || null;

      if (targetTeamId) {
        const updatedTeam = normalizeTeam(
          await api.del(`/api/teams/${targetTeamId}/members/${employeeId}`)
        );
        dispatch({ type: 'UPSERT_TEAM', payload: updatedTeam });
      }

      if (!teamIdArg && emp) {
        const updatedEmp = await api.patch(`/api/employees/${employeeId}`, {
          status: 'deactivated',
        });
        dispatch({ type: 'UPDATE_EMPLOYEE', payload: updatedEmp });
      } else {
        await refreshEmployeesAndTeams();
      }
    },
    [state.employees, refreshEmployeesAndTeams]
  );

  // ─── Skills Taxonomy CRUD (Live Neon DB) ───

  const createSkillCategory = useCallback(
    async (name) => {
      const created = await api.post('/api/skill-categories', { name });
      await refreshSkills();
      return created;
    },
    [refreshSkills]
  );

  const deleteSkillCategory = useCallback(
    async (categoryId) => {
      const res = await api.del(`/api/skill-categories/${categoryId}`);
      await refreshSkills();
      return res;
    },
    [refreshSkills]
  );

  const createSkill = useCallback(
    async (name, categoryId = null) => {
      const created = await api.post('/api/skills', {
        name,
        categoryId: categoryId === '__uncategorized__' ? null : categoryId,
      });
      await refreshSkills();
      return created;
    },
    [refreshSkills]
  );

  const updateSkill = useCallback(
    async (skillId, updates) => {
      const updated = await api.patch(`/api/skills/${skillId}`, updates);
      await refreshSkills();
      return updated;
    },
    [refreshSkills]
  );

  const deleteSkill = useCallback(
    async (skillId) => {
      const res = await api.del(`/api/skills/${skillId}`);
      await refreshSkills();
      return res;
    },
    [refreshSkills]
  );

  const updateSkillCategories = useCallback((nextCategories) => {
    dispatch({ type: 'SET_SKILL_CATEGORIES', payload: nextCategories });
  }, []);

  // ─── Projects CRUD (Live Neon DB) ───

  const createProject = useCallback(async (projectData) => {
    const created = await api.post('/api/projects', projectData);
    dispatch({ type: 'UPSERT_PROJECT', payload: created });
    return created;
  }, []);

  const updateProject = useCallback(async (projectId, updates) => {
    const updated = await api.patch(`/api/projects/${projectId}`, updates);
    dispatch({ type: 'UPSERT_PROJECT', payload: updated });
    return updated;
  }, []);

  const deleteProject = useCallback(async (projectId) => {
    await api.del(`/api/projects/${projectId}`);
    dispatch({ type: 'DELETE_PROJECT', payload: projectId });
  }, []);

  // ─── Working Calendar (Live Neon DB) ───

  const updateWorkingCalendar = useCallback(
    async (nextCalendar) => {
      const prev = state.workingCalendar;
      dispatch({ type: 'SET_WORKING_CALENDAR', payload: nextCalendar });
      try {
        await api.put('/api/settings/working_calendar', nextCalendar);
        return nextCalendar;
      } catch (err) {
        console.error('updateWorkingCalendar failed:', err);
        dispatch({ type: 'SET_WORKING_CALENDAR', payload: prev });
        throw err;
      }
    },
    [state.workingCalendar]
  );

  // ─── Query Helpers ───

  const calculateProjectProgress = useCallback(
    (projectId) => {
      const project = state.projects.find((p) => p.id === projectId);
      if (!project) return 0;
      const projTasks = state.tasks.filter(
        (t) => project.taskIds?.includes(t.id) || t.assignedProject === projectId
      );
      if (projTasks.length === 0) return project.progress || 0;
      return Math.round(
        projTasks.reduce((sum, t) => sum + (t.progress || 0), 0) / projTasks.length
      );
    },
    [state.projects, state.tasks]
  );

  const getEmployeeById = useCallback(
    (id) => state.employees.find((e) => e.id === id),
    [state.employees]
  );
  const getTaskById = useCallback(
    (id) => state.tasks.find((t) => t.id === id),
    [state.tasks]
  );
  const getTeamById = useCallback(
    (id) => state.teams.find((t) => t.id === id),
    [state.teams]
  );
  const getProjectById = useCallback(
    (id) => state.projects.find((p) => p.id === id),
    [state.projects]
  );

  const getCurrentEmployeeId = useCallback(
    (userId) => {
      const emp = state.employees.find((e) => e.userId === userId);
      return emp?.id || USER_EMPLOYEE_MAP[userId] || null;
    },
    [state.employees]
  );

  const getTasksByEmployee = useCallback(
    (empId) =>
      state.tasks.filter(
        (t) =>
          t.assignedTo === empId ||
          (t.teamMembers && t.teamMembers.some((m) => m.employeeId === empId))
      ),
    [state.tasks]
  );

  const getTasksByStatus = useCallback(
    (status) => state.tasks.filter((t) => t.status === status),
    [state.tasks]
  );

  const getTasksByTeam = useCallback(
    (teamId) => {
      const team = state.teams.find((t) => t.id === teamId);
      if (!team) return [];
      return state.tasks.filter(
        (t) =>
          team.members.includes(t.assignedTo) ||
          (t.teamMembers &&
            t.teamMembers.some((m) => team.members.includes(m.employeeId)))
      );
    },
    [state.tasks, state.teams]
  );

  const getUnreadNotificationCount = useCallback(
    (role, employeeId = null) =>
      state.notifications.filter((n) => {
        if (n.read) return false;
        if (n.forEmployee) {
          return employeeId ? n.forEmployee === employeeId : true;
        }
        return !n.forRole || n.forRole === role;
      }).length,
    [state.notifications]
  );

  const searchAll = useCallback(
    (query) => {
      if (!query) return { tasks: [], employees: [], projects: [] };
      const q = query.toLowerCase();
      return {
        tasks: state.tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q)
        ),
        employees: state.employees.filter(
          (e) =>
            e.name.toLowerCase().includes(q) || e.title.toLowerCase().includes(q)
        ),
        projects: state.projects.filter((p) => p.name.toLowerCase().includes(q)),
      };
    },
    [state.tasks, state.employees, state.projects]
  );

  return (
    <AppContext.Provider
      value={{
        ...state,
        refreshData,
        refreshSkills,
        refreshEmployeesAndTeams,
        refreshLeaves,
        refreshReassignments,
        refreshRiskDismissals,
        addTask,
        updateTask,
        deleteTask,
        updateTaskProgress,
        addTaskComment,
        reportTaskBlocker,
        submitTaskReview,
        assignTaskIndividual,
        assignTaskTeam,
        reassignTask,
        createReassignmentRequest,
        reviewReassignment,
        addReassignmentHistory,
        createLeaveRequest,
        reviewLeaveRequest,
        deleteLeaveRequest,
        dismissRiskAlert,
        restoreRiskAlert,
        getTaskTimeSessions,
        startTask,
        pauseTask,
        resumeTask,
        submitTaskForReview,
        approveTask,
        requestRevision,
        addEmployee,
        updateEmployeeProfile,
        addTeam,
        updateTeam,
        deleteTeam,
        addTeamMember,
        removeTeamMember,
        sendTeamChatMessage,
        createSkillCategory,
        deleteSkillCategory,
        createSkill,
        updateSkill,
        deleteSkill,
        updateSkillCategories,
        createProject,
        updateProject,
        deleteProject,
        updateWorkingCalendar,
        calculateProjectProgress,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        getEmployeeById,
        getTaskById,
        getTeamById,
        getProjectById,
        getCurrentEmployeeId,
        getTasksByEmployee,
        getTasksByStatus,
        getTasksByTeam,
        getUnreadNotificationCount,
        searchAll,
        dispatch,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}