import { z } from 'zod';

import { requestValidated } from '@/shared/api/apiClient';

const systemInfoSchema = z.object({
  application: z.object({ name: z.string(), version: z.string(), nodeEnv: z.string() }),
  auth: z.object({ mode: z.string() }).optional(),
});

export type SystemInfo = z.infer<typeof systemInfoSchema>;

export async function getSystemInfo(signal?: AbortSignal): Promise<SystemInfo> {
  return (await requestValidated('/system/info', systemInfoSchema, { signal })).data;
}
