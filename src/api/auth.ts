/**
 * Authentication API functions
 * 
 * Handles user registration, login, and token refresh
 */

import { apiClient } from './client';
import { AuthResponse, LoginCredentials, RegisterCredentials } from '../types';

/**
 * API Response wrapper
 */
interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

/**
 * Register a new user
 * 
 * @param credentials - Username and password
 * @returns Authentication response with JWT token and user data
 */
export const register = async (
  credentials: RegisterCredentials
): Promise<AuthResponse> => {
  const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', {
    username: credentials.username,
    password: credentials.password,
  });

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Registration failed');
  }

  return response.data.data;
};

/**
 * Login with username and password
 * 
 * @param credentials - Username and password
 * @returns Authentication response with JWT token and user data
 */
export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', {
    username: credentials.username,
    password: credentials.password,
  });

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Login failed');
  }

  return response.data.data;
};

/**
 * Refresh JWT token
 * 
 * @returns New authentication response with refreshed token
 */
export const refreshToken = async (): Promise<AuthResponse> => {
  const response = await apiClient.post<ApiResponse<AuthResponse>>('/auth/refresh');

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Token refresh failed');
  }

  return response.data.data;
};

