import { requestValidated } from '@/shared/api/apiClient';
import { tokenResponseSchema, userSchema } from '@/features/auth/api/authSchemas';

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
