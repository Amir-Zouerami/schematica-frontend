export type SystemRole = 'admin' | 'member' | 'guest';

export interface User {
  id: string;
  email: string;
  displayName: string;
  status: 'active' | 'disabled';
  systemRole: SystemRole;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
  /** Invitations only reach a confirmed address. */
  emailVerified: boolean;
}

export interface Session {
  accessToken: string;
  expiresAt: string;
  user: User;
}

export interface SystemInfo {
  application: { name: string; version: string };
  auth: { gitlabEnabled: boolean; emailVerificationByMail: boolean };
}

export interface SignUpOptions {
  /** Whether someone may register with an email and a password right now. */
  password: boolean;
  /** True until the first account, the administrator's, exists. */
  firstAccount: boolean;
}

export interface AuthGateway {
  systemInfo(signal?: AbortSignal): Promise<SystemInfo>;
  signUpOptions(signal?: AbortSignal): Promise<SignUpOptions>;
  login(input: { email: string; password: string }): Promise<Session>;
  register(input: { email: string; password: string; displayName: string }): Promise<Session>;
  /** Where the browser goes to sign in with GitLab. */
  gitlabUrl(): string;
  me(signal?: AbortSignal): Promise<User>;
  /** Mails a fresh link to the signed-in person's address. */
  sendVerificationLink(): Promise<void>;
  /** With the token from a mailed link. Needs no session. */
  confirmEmail(token: string): Promise<void>;
  logout(): Promise<void>;
  /** Revokes every session and API token of the account, including this one. */
  changePassword(input: { currentPassword: string; newPassword: string }): Promise<void>;
  /** The image as base64. */
  setPicture(data: string): Promise<void>;
}
