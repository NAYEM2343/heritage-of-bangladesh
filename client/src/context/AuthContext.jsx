import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const bootstrappedRef = useRef(false);

  const refreshUser = useCallback(async ({ signal } = {}) => {
    try {
      const currentUser = await fetchCurrentUser({ signal });
      if (currentUser) {
        setUser(currentUser);
        setStatus('authenticated');
        return currentUser;
      }
      setUser(null);
      setStatus('unauthenticated');
      return null;
    } catch (error) {
      if (error?.name === 'AbortError') {
        throw error;
      }
      setUser(null);
      setStatus('unauthenticated');
      if (error?.status === 401 || error?.status === 403) {
        return null;
      }
      return null;
    }
  }, []);

  useEffect(() => {
    if (bootstrappedRef.current) {
      return undefined;
    }
    bootstrappedRef.current = true;

    const controller = new AbortController();

    fetchCurrentUser({ signal: controller.signal })
      .then((currentUser) => {
        if (controller.signal.aborted) return;
        if (currentUser) {
          setUser(currentUser);
          setStatus('authenticated');
        } else {
          setUser(null);
          setStatus('unauthenticated');
        }
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === 'AbortError') {
          return;
        }
        setUser(null);
        setStatus('unauthenticated');
      });

    return () => {
      controller.abort();
      bootstrappedRef.current = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const loginPayload = await loginUser(credentials);
    const verifiedUser = await fetchCurrentUser();
    const resolvedUser = verifiedUser || loginPayload?.user || null;

    if (!resolvedUser) {
      setUser(null);
      setStatus('unauthenticated');
      throw new Error('Login completed, but session verification failed.');
    }

    setUser(resolvedUser);
    setStatus('authenticated');
    return resolvedUser;
  }, []);

  const register = useCallback(async (registrationData) => {
    return registerUser(registrationData);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const hasRole = useCallback(
    (roleCode) => {
      if (!roleCode || !Array.isArray(user?.roles)) return false;
      return user.roles.includes(roleCode);
    },
    [user]
  );

  const updateUser = useCallback((updates) => {
    if (!updates) return;
    setUser((prev) => {
      const next = typeof updates === 'function' ? updates(prev) : { ...(prev || {}), ...updates };
      if (!next) return prev;
      if (prev && typeof next === 'object') {
        const prevKeys = Object.keys(prev);
        const nextKeys = Object.keys(next);
        if (prevKeys.length === nextKeys.length) {
          let identical = true;
          for (const key of nextKeys) {
            if (Array.isArray(prev[key]) && Array.isArray(next[key])) {
              if (
                prev[key].length !== next[key].length ||
                prev[key].some((v, i) => v !== next[key][i])
              ) {
                identical = false;
                break;
              }
            } else if (prev[key] !== next[key]) {
              identical = false;
              break;
            }
          }
          if (identical) return prev;
        }
      }
      return next;
    });
    setStatus('authenticated');
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      isLoading: status === 'loading',
      isAuthenticated: status === 'authenticated' && Boolean(user),
      hasRole,
      login,
      register,
      logout,
      refreshUser,
      updateUser,
    }),
    [user, status, hasRole, login, register, logout, refreshUser, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
