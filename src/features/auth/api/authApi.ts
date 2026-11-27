import { tokenResponseSchema, userSchema } from '@/features/auth/api/authSchemas';
import { apiRequest, requestValidated } from '@/shared/api/apiClient';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  displayName: string;
}

export async function login(input: LoginInput) {
  return (
    await requestValidated('/auth/login', tokenResponseSchema, {
      method: 'POST',
      body: { ...input },
    })
  ).data;
}

export async function register(input: RegisterInput) {
  return (
    await requestValidated('/auth/register', tokenResponseSchema, {
      method: 'POST',
      body: { ...input },
    })
  ).data;
}

export async function getCurrentUser(signal?: AbortSignal) {
  return (await requestValidated('/auth/me', userSchema, { signal })).data;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

/** The server revokes every session and API token of the account, including this one. */
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  await apiRequest('/auth/password', { method: 'PATCH', body: { ...input } });
}
