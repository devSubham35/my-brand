import { functionBaseUrl } from "@neon/env";

import { getServerEnvironment } from "@/lib/env/server";

export function getHelloFunctionUrl(): string {
  const environment = getServerEnvironment();

  return functionBaseUrl("hello", {
    NEON_BRANCH_ID: environment.NEON_BRANCH_ID,
    NEON_FUNCTION_HOST_SUFFIX: environment.NEON_FUNCTION_HOST_SUFFIX,
  });
}
