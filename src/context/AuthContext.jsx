import { createContext, useContext, useReducer, useEffect } from 'react';
import { mockUsers } from '../data/mockData';
import { DEMO_ACCOUNTS, ROLES } from '../types/constants';

const AuthContext = createContext(null);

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
    const saved = localStorage.getItem('assignly_user');
    if (saved) {
      try {
        const user = JSON.parse(saved);
        // Check if user has been deactivated in storage
        const savedUsers = localStorage.getItem('assignly_dynamic_users');
        const usersList = savedUsers ? JSON.parse(savedUsers) : mockUsers;
        const current = usersList.find(u => u.id === user.id || u.email === user.email);

        if (current && (current.status === 'deactivated' || current.status === 'inactive')) {
          localStorage.removeItem('assignly_user');
          dispatch({ type: 'SET_LOADING', payload: false });
        } else {
          dispatch({ type: 'LOGIN', payload: user });
        }
      } catch {
        localStorage.removeItem('assignly_user');
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } else {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, []);

  const login = (emailOrUsername, password) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Load custom accounts from localStorage
        const savedAccounts = localStorage.getItem('assignly_accounts');
        const customAccounts = savedAccounts ? JSON.parse(savedAccounts) : [];
        const allAccounts = [...DEMO_ACCOUNTS, ...customAccounts];

        const savedUsers = localStorage.getItem('assignly_dynamic_users');
        const allUsers = savedUsers ? JSON.parse(savedUsers) : mockUsers;

        const input = emailOrUsername.toLowerCase().trim();
        const account = allAccounts.find(a => 
          (a.email.toLowerCase() === input || a.username?.toLowerCase() === input) && a.password === password
        );

        if (account) {
          const userData = allUsers.find(u => u.email.toLowerCase() === account.email.toLowerCase() || u.id === account.userId);
          
          if (!userData) {
            dispatch({ type: 'SET_ERROR', payload: 'User profile data not found' });
            reject(new Error('User profile data not found'));
            return;
          }

          // Check if user is deactivated / inactive
          if (userData.status === 'deactivated' || userData.status === 'inactive') {
            dispatch({ type: 'SET_ERROR', payload: 'Account has been deactivated. Login access disabled.' });
            reject(new Error('Account has been deactivated. Login access disabled.'));
            return;
          }

          localStorage.setItem('assignly_user', JSON.stringify(userData));
          dispatch({ type: 'LOGIN', payload: userData });
          resolve(userData);
        } else {
          dispatch({ type: 'SET_ERROR', payload: 'Invalid email/username or password' });
          reject(new Error('Invalid email/username or password'));
        }
      }, 600);
    });
  };

  const signup = (userData) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    return new Promise((resolve) => {
      setTimeout(() => {
        const newUser = {
          id: `u${Date.now()}`,
          name: userData.name,
          email: userData.email,
          role: userData.role || ROLES.EMPLOYEE,
          title: userData.title || 'New Member',
          department: userData.department || 'Engineering',
          avatar: null,
          status: 'active',
          joinDate: new Date().toISOString().split('T')[0],
        };

        // Persist to dynamic users
        const savedUsers = localStorage.getItem('assignly_dynamic_users');
        const usersList = savedUsers ? JSON.parse(savedUsers) : mockUsers;
        usersList.push(newUser);
        localStorage.setItem('assignly_dynamic_users', JSON.stringify(usersList));

        localStorage.setItem('assignly_user', JSON.stringify(newUser));
        dispatch({ type: 'LOGIN', payload: newUser });
        resolve(newUser);
      }, 600);
    });
  };

  const logout = () => {
    localStorage.removeItem('assignly_user');
    dispatch({ type: 'LOGOUT' });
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
