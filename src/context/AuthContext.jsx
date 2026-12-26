import { createContext, useContext, useReducer, useEffect } from 'react';
import { ROLES } from '../types/constants';
import { api, getToken, setToken, clearToken } from '../services/api';

const AuthContext = createContext(null);

function emitAuthChange() {
  window.dispatchEvent(new Event('assignly:auth-change'));
}

function authReducer(state, action) {
  switch (action.type) {
    case 'LOGIN':
      return { ...state, user: action.payload, isAuthenticated: true, loading: false, error: null };
    case 'LOGOUT':
      return { ...state, user: null, isAuthenticated: false, loading: false, error: null };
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

    if (!token) {
      dispatch({ type: 'SET_LOADING', payload: false });
      return;
    }

    api
      .get('/api/auth/me')
      .then((user) => {
        if (!active) return;
        localStorage.setItem('assignly_user', JSON.stringify(user));
        dispatch({ type: 'LOGIN', payload: user });
        emitAuthChange();
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          clearToken();
          localStorage.removeItem('assignly_user');
        }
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
      localStorage.setItem('assignly_user', JSON.stringify(data.user));
      dispatch({ type: 'LOGIN', payload: data.user });
      emitAuthChange();
      return data.user;
    } catch (err) {
      const message = err.message || 'Invalid email/username or password';
      dispatch({ type: 'SET_ERROR', payload: message });
      throw new Error(message);
    }
  };

  const signup = async () => {
    const message = 'Account registration endpoint is not enabled yet. Please use a demo account.';
    dispatch({ type: 'SET_ERROR', payload: message });
    throw new Error(message);
  };

  const logout = () => {
    clearToken();
    localStorage.removeItem('assignly_user');
    dispatch({ type: 'LOGOUT' });
    emitAuthChange();
  };

  const clearError = () => dispatch({ type: 'SET_ERROR', payload: null });

  const getRoleRedirect = (role) => {
    switch (role) {
      case ROLES.MANAGER: return '/manager/dashboard';
      case ROLES.TEAM_LEAD: return '/team-lead/dashboard';
      case ROLES.EMPLOYEE: return '/employee/dashboard';
      case ROLES.ADMIN: return '/admin/dashboard';
      default: return '/login';
    }
  };

  return (
    <AuthContext.Provider value={{ ...state, login, signup, logout, clearError, getRoleRedirect }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}