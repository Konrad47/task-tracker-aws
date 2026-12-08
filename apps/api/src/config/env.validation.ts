import { z } from 'zod';

const envSchema = z.discriminatedUnion('AUTH_MODE', [
  z.object({ AUTH_MODE: z.literal('dev') }).passthrough(),
  z
    .object({
      AUTH_MODE: z.literal('cognito'),
      COGNITO_USER_POOL_ID: z.string().min(1),
      COGNITO_CLIENT_ID: z.string().min(1),
    })
    .passthrough(),
]);

export type AuthMode = z.infer<typeof envSchema>['AUTH_MODE'];

export function validateEnv(env: Record<string, unknown>) {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid environment configuration: ${result.error.message}`);
  }
  return result.data;
}
