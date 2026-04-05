import { atom, selector } from 'recoil';
import type { User } from '@/types';

export const accessTokenState = atom<string | null>({
  key: 'accessTokenState',
  default: typeof window !== 'undefined' ? localStorage.getItem('access_token') : null,
});

export const currentUserState = atom<User | null>({
  key: 'currentUserState',
  default: null,
});

export const isAuthenticatedSelector = selector({
  key: 'isAuthenticatedSelector',
  get: ({ get }) => {
    const token = get(accessTokenState);
    return !!token;
  },
});
