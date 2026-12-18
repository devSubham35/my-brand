import { z } from "zod";

import { withVerifiedPostgresSsl } from "@/lib/postgres-url";

const serverEnvironmentSchema = z.object({
  DATABASE_URL: z.url().transform(withVerifiedPostgresSsl),
  DATABASE_URL_UNPOOLED: z.url().transform(withVerifiedPostgresSsl),
  NEON_AUTH_BASE_URL: z.url(),
  NEON_AUTH_COOKIE_SECRET: z.string().min(32),
  NEON_BRANCH: z.string().min(1),
  NEON_BRANCH_ID: z.string().min(1),
  NEON_FUNCTION_HOST_SUFFIX: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  AWS_ENDPOINT_URL_S3: z.url(),
  AWS_REGION: z.string().min(1),
});

export type ServerEnvironment = z.infer<typeof serverEnvironmentSchema>;

let cachedEnvironment: ServerEnvironment | undefined;

export function getServerEnvironment(): ServerEnvironment {
  cachedEnvironment ??= serverEnvironmentSchema.parse(process.env);
  return cachedEnvironment;
}
