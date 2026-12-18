import { createNeonAuth } from "@neon/auth/next/server";

import { getServerEnvironment } from "@/lib/env/server";

const environment = getServerEnvironment();

export const auth = createNeonAuth({
  baseUrl: environment.NEON_AUTH_BASE_URL,
  cookies: {
    secret: environment.NEON_AUTH_COOKIE_SECRET,
  },
});
