import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('medicare_user');
    return saved ? (JSON.parse(saved) as User) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('medicare_token'));
  const [loading, setLoading] = useState<boolean>(!!localStorage.getItem('medicare_token'));

  const persistSession = (data: AuthResponse) => {
    localStorage.setItem('medicare_token', data.access_token);
    localStorage.setItem('medicare_user', JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
  };

  const refreshUser = async () => {
    const currentToken = localStorage.getItem('medicare_token');
    if (!currentToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get<User>('/auth/me');
      setUser(res.data);
      localStorage.setItem('medicare_user', JSON.stringify(res.data));
    } catch {
      localStorage.removeItem('medicare_token');
      localStorage.removeItem('medicare_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await apiClient.post<AuthResponse>('/auth/login', { email, password });
    persistSession(res.data);
    return res.data.user;
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    phone?: string
  ): Promise<User> => {
    const res = await apiClient.post<AuthResponse>('/auth/register', {
      name,
      email,
      password,
      phone: phone || null,
    });
    persistSession(res.data);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('medicare_token');
    localStorage.removeItem('medicare_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
