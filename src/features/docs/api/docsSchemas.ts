import { z } from 'zod';

const optionalText = z.string().nullable();

export const operationSummarySchema = z.object({
  path: z.string(),
  method: z.string(),
  operationId: optionalText,
  summary: optionalText,
  description: optionalText,
  tags: z.array(z.string()),
  deprecated: z.boolean(),
});
export type OperationSummary = z.infer<typeof operationSummarySchema>;

export const docsOverviewSchema = z.object({
  title: z.string(),
  version: z.string(),
  description: optionalText,
  openapiVersion: z.string(),
  servers: z.array(z.object({ url: z.string(), description: optionalText })),
  groups: z.array(
    z.object({
      name: z.string(),
      description: optionalText,
      operations: z.array(operationSummarySchema),
    }),
  ),
  operationCount: z.number(),
  schemaCount: z.number(),
});
export type DocsOverview = z.infer<typeof docsOverviewSchema>;

export const operationDetailSchema = operationSummarySchema.extend({
  parameters: z.array(
    z.object({
      name: z.string(),
      location: z.string(),
      required: z.boolean(),
      description: optionalText,
      schema: z.unknown(),
    }),
  ),
  requestBody: z
    .object({
      required: z.boolean(),
      description: optionalText,
      rawRequestBody: z.unknown(),
    })
    .nullable(),
  responses: z.array(
    z.object({
      statusCode: z.string(),
      description: optionalText,
      headerNames: z.array(z.string()),
      rawResponse: z.unknown(),
    }),
  ),
});
export type OperationDetail = z.infer<typeof operationDetailSchema>;

export const componentDetailSchema = z.object({ rawComponent: z.unknown() });
