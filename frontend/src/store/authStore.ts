import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import axios from 'axios';
import { api } from '@/services/api';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

interface User {
  id: string;
  email: string;
  nome: string;
  telefone?: string;
  ativo: boolean;
  doisFatoresAtivo: boolean;
  ultimoLogin?: string;
  permissions: string[];
}

function normalizeUser(rawUser: User): User {
  return {
    ...rawUser,
    permissions: Array.isArray(rawUser?.permissions) ? rawUser.permissions : [],
  };
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, twoFactorCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  setUser: (user: User) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  initializeAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: true,

      login: async (email, password, twoFactorCode) => {
        set({ isLoading: true });
        try {
          const payload = {
            email,
            password,
            ...(twoFactorCode?.trim() ? { twoFactorCode: twoFactorCode.trim() } : {}),
          };
          const response = await api.post('/auth/login', payload);
          const { user, accessToken, refreshToken } = response.data;
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          set({
            user: normalizeUser(user),
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        const { accessToken } = get();
        try {
          if (accessToken) {
            await api.post('/auth/logout');
          }
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          delete api.defaults.headers.common['Authorization'];
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
          });
        }
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get();
        if (!refreshToken) throw new Error('No refresh token');

        try {
          const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          const { accessToken, refreshToken: newRefreshToken } = response.data;
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          set({ accessToken, refreshToken: newRefreshToken });
        } catch (error) {
          delete api.defaults.headers.common['Authorization'];
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
          });
          throw error;
        }
      },

      setUser: (user) => set({ user: normalizeUser(user) }),
      setTokens: (accessToken, refreshToken) => {
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        set({ accessToken, refreshToken });
      },

      initializeAuth: async () => {
        const { accessToken, refreshToken } = get();
        if (!accessToken || !refreshToken) {
          set({ isLoading: false });
          return;
        }
        try {
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          const response = await api.get('/auth/me');
          set({ user: normalizeUser(response.data), isAuthenticated: true, isLoading: false });
        } catch {
          try {
            await get().refreshAccessToken();
            const response = await api.get('/auth/me');
            set({ user: normalizeUser(response.data), isAuthenticated: true, isLoading: false });
          } catch {
            delete api.defaults.headers.common['Authorization'];
            set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false, isLoading: false });
          }
        }
      },
    }),
    {
      name: 'arfpme-auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

if (typeof window !== 'undefined') {
  useAuthStore.getState().initializeAuth();
}