import { z } from 'zod';

import { isJsonValue, type JsonObject } from '@/shared/types/json';

export const jsonObjectSchema = z.custom<JsonObject>(
  (value) =>
    typeof value === 'object' && value !== null && !Array.isArray(value) && isJsonValue(value),
);
