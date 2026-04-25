/**
 * Authentication State Store (Zustand)
 * 
 * Manages authentication state, JWT tokens, and current user
 */

import { create } from 'zustand';
import { User } from '../types';
import { login as loginAPI, register as registerAPI, refreshToken as refreshTokenAPI } from '../api/auth';
import { storeSecure, getSecure, deleteSecure, STORAGE_KEYS } from '../storage/secureStorage';

interface AuthState {
  token: string | null;
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  bootstrap: () => Promise<void>;
  setToken: (token: string) => void;
  setUser: (user: User) => void;
}

/**
 * Auth store using Zustand
 */
export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  currentUser: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (username: string, password: string) => {
    try {
      set({ isLoading: true });
      const response = await loginAPI({ username, password });
      await storeSecure(STORAGE_KEYS.JWT_TOKEN, response.token);
      set({
        token: response.token,
        currentUser: response.user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (username: string, password: string) => {
    try {
      set({ isLoading: true });
      const response = await registerAPI({ username, password, confirmPassword: password });
      await storeSecure(STORAGE_KEYS.JWT_TOKEN, response.token);
      set({
        token: response.token,
        currentUser: response.user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    await deleteSecure(STORAGE_KEYS.JWT_TOKEN);
    set({ token: null, currentUser: null, isAuthenticated: false });
  },

  refreshToken: async () => {
    try {
      const response = await refreshTokenAPI();
      await storeSecure(STORAGE_KEYS.JWT_TOKEN, response.token);
      set({ token: response.token });
    } catch (error) {
      // If refresh fails, logout
      await get().logout();
      throw error;
    }
  },

  bootstrap: async () => {
    try {
      set({ isLoading: true });
      const token = await getSecure(STORAGE_KEYS.JWT_TOKEN);
      if (token) {
        // Token exists, verify it's still valid by trying to refresh
        try {
          const response = await refreshTokenAPI();
          await storeSecure(STORAGE_KEYS.JWT_TOKEN, response.token);
          set({
            token: response.token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          // Token invalid, clear it
          await deleteSecure(STORAGE_KEYS.JWT_TOKEN);
          set({ token: null, isAuthenticated: false, isLoading: false });
        }
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      set({ isLoading: false });
    }
  },

  setToken: (token: string) => {
    set({ token, isAuthenticated: !!token });
  },

  setUser: (user: User) => {
    set({ currentUser: user });
  },

  /**
   * Force logout - clears all auth state immediately
   * Used when authentication is required but user is not authenticated
   */
  forceLogout: async () => {
    console.warn('User not authenticated. Forcing logout...');
    await get().logout();
  },
}));

/**
 * Helper function to check authentication and auto-logout if not authenticated
 * Use this in stores that require authentication
 */
export const requireAuth = async (): Promise<User> => {
  const authStore = useAuthStore.getState();
  const currentUser = authStore.currentUser;
  const isAuthenticated = authStore.isAuthenticated;

  if (!currentUser || !isAuthenticated) {
    // Force logout immediately
    await authStore.forceLogout();
    throw new Error('User not authenticated. Please login again.');
  }

  return currentUser;
};

