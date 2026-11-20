import { z } from 'zod';

export const lintPolicySchema = z.enum(['off', 'warn', 'strict']);
export type LintPolicy = z.infer<typeof lintPolicySchema>;

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  validation: z.object({ lintPolicy: lintPolicySchema }),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Project = z.infer<typeof projectSchema>;

export const paginationSchema = z.object({
  page: z.number(),
  pageSize: z.number(),
  totalItems: z.number(),
  totalPages: z.number(),
});

export const projectListSchema = z.object({
  items: z.array(projectSchema),
  meta: paginationSchema,
});

export const projectRoleSchema = z.enum(['owner', 'editor', 'viewer']);
export type ProjectRole = z.infer<typeof projectRoleSchema>;

export const dashboardSummarySchema = z.object({
  user: z.object({ id: z.string(), displayName: z.string() }),
  projectCount: z.number(),
  pendingInvitationCount: z.number(),
  unreadNotificationCount: z.number(),
  recentProjects: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().nullable(),
      role: projectRoleSchema,
      unreadNotificationCount: z.number(),
      updatedAt: z.string(),
    }),
  ),
});
export type DashboardSummary = z.infer<typeof dashboardSummarySchema>;
