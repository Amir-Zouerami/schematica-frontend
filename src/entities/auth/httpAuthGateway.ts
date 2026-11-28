import { z } from 'zod';

import type { AuthGateway, SignUpOptions, SystemInfo } from '@/entities/auth/authGateway';

import { sessionSchema, userSchema } from '@/entities/auth/userSchema';
import { apiPrefix, type HttpClient } from '@/shared/api/httpClient';

const systemInfoSchema: z.ZodType<SystemInfo> = z.object({
  application: z.object({ name: z.string(), version: z.string() }),
  auth: z.object({ gitlabEnabled: z.boolean(), emailVerificationByMail: z.boolean() }),
});

const signUpOptionsSchema: z.ZodType<SignUpOptions> = z.object({
  password: z.boolean(),
  firstAccount: z.boolean(),
});

export function createHttpAuthGateway(http: HttpClient, baseUrl: string): AuthGateway {
  return {
    systemInfo: async (signal) =>
      (await http.read('/system/info', systemInfoSchema, { signal })).data,
    signUpOptions: async (signal) =>
      (await http.read('/auth/sign-up-options', signUpOptionsSchema, { signal })).data,
    login: async (input) =>
      (await http.read('/auth/login', sessionSchema, { method: 'POST', body: { ...input } })).data,
    register: async (input) =>
      (await http.read('/auth/register', sessionSchema, { method: 'POST', body: { ...input } }))
        .data,
    gitlabUrl: () => `${baseUrl.replace(/\/$/, '')}${apiPrefix}/auth/gitlab`,
    me: async (signal) => (await http.read('/auth/me', userSchema, { signal })).data,
    sendVerificationLink: async () => {
      await http.send('/auth/email-verification', { method: 'POST' });
    },
    confirmEmail: async (token) => {
      await http.send('/auth/email-verification/confirm', { method: 'POST', body: { token } });
    },
    logout: async () => {
      await http.send('/auth/logout', { method: 'POST' });
    },
    changePassword: async (input) => {
      await http.send('/auth/password', { method: 'PATCH', body: { ...input } });
    },
    setPicture: async (data) => {
      await http.send('/auth/me/picture', { method: 'PUT', body: { data } });
    },
  };
}
