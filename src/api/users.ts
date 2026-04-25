/**
 * Users/Contacts API functions
 * 
 * Handles fetching user directory and contact information
 */

import { apiClient } from './client';
import { GetUsersResponse, User } from '../types';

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
 * Get all users (for contacts list)
 * 
 * @returns Array of all users in the system (excluding current user)
 */
export const getAllUsers = async (): Promise<GetUsersResponse> => {
  const response = await apiClient.get<ApiResponse<GetUsersResponse>>('/users');

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to fetch users');
  }

  return response.data.data;
};

/**
 * Get user by ID
 * 
 * @param userId - ID of the user
 * @returns User object
 */
export const getUserById = async (userId: string): Promise<User> => {
  const response = await apiClient.get<ApiResponse<User>>(`/users/${userId}`);

  if (!response.data.ok || !response.data.data) {
    throw new Error(response.data.error?.message || 'Failed to fetch user');
  }

  return response.data.data;
};

