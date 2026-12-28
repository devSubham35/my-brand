import { sql } from "drizzle-orm";

import { getHelloFunctionUrl } from "@/lib/neon-function";

export const dynamic = "force-dynamic";

type ServiceCheck = {
  ok: boolean;
  detail: string;
};

async function checkPostgres(): Promise<ServiceCheck> {
  const { db } = await import("@/db");
  await db.execute(sql`select 1 as connected`);
  return { ok: true, detail: "Pooled Postgres query completed" };
}

async function checkAuth(): Promise<ServiceCheck> {
  const { auth } = await import("@/lib/auth/server");
  const result = await auth.getSession();

  return {
    ok: !result.error,
    detail: result.data?.user
      ? "Managed Auth session resolved"
      : "Managed Auth reachable; no active session",
  };
}

async function checkStorage(): Promise<ServiceCheck> {
  const { productFiles } = await import("@/lib/storage");
  await productFiles.exists("health/nonexistent-probe.txt");
  return { ok: true, detail: "Private uploads bucket reachable" };
}

async function checkFunction(): Promise<ServiceCheck> {
  const response = await fetch(getHelloFunctionUrl(), {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Neon Function returned HTTP ${response.status}`);
  }

  const payload: unknown = await response.json();
  const message =
    typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    typeof payload.message === "string"
      ? payload.message
      : "Function responded";

  return { ok: true, detail: message };
}

async function runCheck(
  check: () => Promise<ServiceCheck>,
  failureDetail: string,
): Promise<ServiceCheck> {
  try {
    return await check();
  } catch {
    return {
      ok: false,
      detail: failureDetail,
    };
  }
}

export async function GET(request: Request): Promise<Response> {
  if (!new URL(request.url).searchParams.has("ready")) return Response.json({ ok: true });
  const token = process.env.HEALTH_CHECK_TOKEN;
  if (!token || request.headers.get("authorization") !== `Bearer ${token}`) {
    return new Response(null, { status: 404 });
  }
  const [postgres, authService, storage, functions] = await Promise.all([
    runCheck(checkPostgres, "Postgres check failed"),
    runCheck(checkAuth, "Managed Auth check failed"),
    runCheck(checkStorage, "Storage check failed"),
    runCheck(checkFunction, "Function check failed"),
  ]);
  const services = { postgres, auth: authService, storage, functions };
  const ok = Object.values(services).every((service) => service.ok);

  return Response.json(
    { ok, services },
    { status: ok ? 200 : 503 },
  );
}
