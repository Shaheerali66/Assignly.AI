import { createContext, useContext, useReducer, useEffect } from 'react';
import { ROLES } from '../types/constants';
import { api, getToken, setToken, clearToken } from '../services/api';

const AuthContext = createContext(null);

function emitAuthChange() {
  window.dispatchEvent(new Event('assignly:auth-change'));
}

function clearLegacyUserCache() {
  try {
    localStorage.removeItem('assignly_user');
  } catch {
    // ignore storage errors
  }
}

function authReducer(state, action) {
  switch (action.type) {
    case 'LOGIN':
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        loading: false,
        error: null,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        loading: false,
        error: null,
      };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };
    default:
      return state;
  }
}

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: true,
  error: null,
};

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    let active = true;
    const token = getToken();
    clearLegacyUserCache();

    if (!token) {
      dispatch({ type: 'SET_LOADING', payload: false });
      return;
    }

    api
      .get('/api/auth/me')
      .then((user) => {
        if (!active) return;
        dispatch({ type: 'LOGIN', payload: user });
        emitAuthChange();
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          clearToken();
        }
        clearLegacyUserCache();
        dispatch({ type: 'LOGOUT' });
        emitAuthChange();
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (emailOrUsername, password) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const data = await api.post('/api/auth/login', {
        email: (emailOrUsername || '').trim(),
        password,
      });

      setToken(data.token);
      clearLegacyUserCache();
      dispatch({ type: 'LOGIN', payload: data.user });
      emitAuthChange();
      return data.user;
    } catch (err) {
      const message = err.message || 'Invalid email/username or password';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw new Error(message);
    }
  };

  // Supports both signup({ name, email, password, ... }) and signup(name, email, password, extra)
  const signup = async (payloadOrName, emailArg, passwordArg, extra = {}) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const body =
        typeof payloadOrName === 'object' && payloadOrName !== null
          ? {
            name: (payloadOrName.name || '').trim(),
            email: (payloadOrName.email || '').trim(),
            username: payloadOrName.username?.trim() || undefined,
            password: payloadOrName.password,
            title: payloadOrName.title?.trim() || 'Team Member',
            department: payloadOrName.department || 'Engineering',
            phone: payloadOrName.phone?.trim() || undefined,
            avatar: payloadOrName.avatar || undefined,
          }
          : {
            name: (payloadOrName || '').trim(),
            email: (emailArg || '').trim(),
            password: passwordArg,
            title: extra.title?.trim() || 'Team Member',
            department: extra.department || 'Engineering',
            phone: extra.phone?.trim() || undefined,
          };

      const data = await api.post('/api/auth/signup', body);
      setToken(data.token);
      clearLegacyUserCache();
      dispatch({ type: 'LOGIN', payload: data.user });
      emitAuthChange();
      return data.user;
    } catch (err) {
      const message = err.message || 'Could not create account';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw new Error(message);
    }
  };

  const updateProfile = async (updates) => {
    const updated = await api.patch('/api/auth/me', updates);
    dispatch({ type: 'UPDATE_USER', payload: updated });
    return updated;
  };

  const logout = () => {
    clearToken();
    clearLegacyUserCache();
    dispatch({ type: 'LOGOUT' });
    emitAuthChange();
  };

  const clearError = () => dispatch({ type: 'SET_ERROR', payload: null });

  const getRoleRedirect = (role) => {
    switch (role) {
      case ROLES.MANAGER:
        return '/manager/dashboard';
      case ROLES.TEAM_LEAD:
        return '/team-lead/dashboard';
      case ROLES.EMPLOYEE:
        return '/employee/dashboard';
      case ROLES.ADMIN:
        return '/admin/dashboard';
      default:
        return '/login';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        signup,
        updateProfile,
        logout,
        clearError,
        getRoleRedirect,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}