import { createContext, useCallback, useContext, useState } from 'react';
import {
  loginUser,
  loginWithGoogle as googleSignInRequest,
  registerUser,
} from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'hireready_token';
const USER_KEY = 'hireready_user';

const readStoredUser = () => {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return null;
    return JSON.parse(rawUser);
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => readStoredUser());

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await loginUser(credentials);
      persistSession(data.token, data.user);
      return data;
    },
    [persistSession]
  );

  const loginWithGoogle = useCallback(
    async (credential) => {
      const data = await googleSignInRequest(credential);
      persistSession(data.token, data.user);
      return data;
    },
    [persistSession]
  );

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    // Registration requires email confirmation before issuing a JWT session
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token),
        login,
        loginWithGoogle,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
