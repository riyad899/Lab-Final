import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('accessToken') || '');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem('accessToken')));

  function saveToken(token) {
    setAccessToken(token);
    if (token) {
      localStorage.setItem('accessToken', token);
    } else {
      localStorage.removeItem('accessToken');
    }
  }

  useEffect(() => {
    if (!accessToken) {
      setUser(null);
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    apiRequest('/users/me', { token: accessToken })
      .then((res) => setUser(res.data))
      .catch(() => {
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, [accessToken]);

  async function login(credentials) {
    const res = await apiRequest('/auth/login', { method: 'POST', body: credentials });
    saveToken(res.data.accessToken);
    setUser(res.data.user);
    return res;
  }

  async function register(payload) {
    const res = await apiRequest('/auth/register', { method: 'POST', body: payload });
    saveToken(res.data.accessToken);
    setUser(res.data.user);
    return res;
  }

  async function refreshAccessToken() {
    const res = await apiRequest('/auth/refresh-token', { method: 'POST' });
    saveToken(res.data.accessToken);
    return res;
  }

  async function logout() {
    await apiRequest('/auth/logout', { method: 'POST' });
    saveToken('');
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        authLoading,
        login,
        register,
        refreshAccessToken,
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
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
