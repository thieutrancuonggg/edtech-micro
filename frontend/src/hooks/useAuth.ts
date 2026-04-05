'use client';

import { useCallback } from 'react';
import { useRecoilState, useRecoilValue } from 'recoil';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { accessTokenState, currentUserState, isAuthenticatedSelector } from '@/store/auth.store';
import type { User } from '@/types';

export function useAuth() {
  const [accessToken, setAccessToken] = useRecoilState(accessTokenState);
  const [user, setUser] = useRecoilState(currentUserState);
  const isAuthenticated = useRecoilValue(isAuthenticatedSelector);
  const router = useRouter();

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.post('/login', { email, password });
    const { access_token, refresh_token, user } = res.data.data;

    localStorage.setItem('access_token', access_token);
    localStorage.setItem('refresh_token', refresh_token);
    setAccessToken(access_token);
    setUser(user);

    return user;
  }, [setAccessToken, setUser]);

  const register = useCallback(async (data: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    role?: string;
  }) => {
    const res = await authApi.post('/register', data);
    const { access_token, refresh_token, user } = res.data.data;

    localStorage.setItem('access_token', access_token);
    localStorage.setItem('refresh_token', refresh_token);
    setAccessToken(access_token);
    setUser(user);

    return user;
  }, [setAccessToken, setUser]);

  const logout = useCallback(async () => {
    try {
      await authApi.post('/logout');
    } catch {}

    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setAccessToken(null);
    setUser(null);
    router.push('/login');
  }, [setAccessToken, setUser, router]);

  const fetchProfile = useCallback(async () => {
    const res = await authApi.get('/me');
    const profile: User = res.data.data;
    setUser(profile);
    return profile;
  }, [setUser]);

  return { user, accessToken, isAuthenticated, login, register, logout, fetchProfile };
}
