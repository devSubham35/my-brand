import { z } from "zod";

export function getSiteUrl(): URL {
  const configured = process.env.SITE_URL;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  const candidate = configured ?? (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");
  return new URL(z.url().parse(candidate));
}
