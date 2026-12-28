import { randomUUID } from "node:crypto";

import { config } from "dotenv";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { z } from "zod";

config({ path: ".env.local" });

const healthResponseSchema = z.object({
  ok: z.boolean(),
  services: z.object({
    postgres: z.object({ ok: z.boolean(), detail: z.string() }),
    auth: z.object({ ok: z.boolean(), detail: z.string() }),
    storage: z.object({ ok: z.boolean(), detail: z.string() }),
    functions: z.object({ ok: z.boolean(), detail: z.string() }),
  }),
});

const appUrl = process.env.NEON_APP_URL ?? "http://localhost:3000";

async function verifyAppServices(): Promise<void> {
  const token = process.env.HEALTH_CHECK_TOKEN;
  if (!token) throw new Error("Set HEALTH_CHECK_TOKEN to verify downstream services.");
  const response = await fetch(`${appUrl}/api/neon/health?ready`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20_000),
  });
  const payload: unknown = await response.json();
  const health = healthResponseSchema.parse(payload);

  if (!response.ok || !health.ok) {
    throw new Error(`App service health failed: ${JSON.stringify(health)}`);
  }

  for (const [service, result] of Object.entries(health.services)) {
    console.log(`PASS ${service}: ${result.detail}`);
  }
}

async function verifyAuthProxy(): Promise<void> {
  const response = await fetch(`${appUrl}/api/auth/get-session`, {
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`Managed Auth proxy returned HTTP ${response.status}`);
  }

  console.log("PASS auth-proxy: signed-out session resolved through the app");
}

async function verifyStorageRoundTrip(): Promise<void> {
  const storageEnvironment = z
    .object({
      AWS_ACCESS_KEY_ID: z.string().min(1),
      AWS_SECRET_ACCESS_KEY: z.string().min(1),
      AWS_ENDPOINT_URL_S3: z.url(),
      AWS_REGION: z.string().min(1),
    })
    .parse(process.env);
  const productFiles = new Files({
    adapter: neon({
      bucket: "uploads",
      endpoint: storageEnvironment.AWS_ENDPOINT_URL_S3,
      region: storageEnvironment.AWS_REGION,
      accessKeyId: storageEnvironment.AWS_ACCESS_KEY_ID,
      secretAccessKey: storageEnvironment.AWS_SECRET_ACCESS_KEY,
    }),
  });
  const key = `health/${randomUUID()}.txt`;
  const expected = `neon-storage-check:${randomUUID()}`;

  try {
    await productFiles.upload(key, expected, { contentType: "text/plain" });
    const stored = await productFiles.download(key);
    const actual = await stored.text();

    if (actual !== expected) {
      throw new Error("Object Storage returned different content");
    }

    console.log("PASS storage-roundtrip: uploaded and downloaded matching bytes");
  } finally {
    await productFiles.delete(key);
  }

  if (await productFiles.exists(key)) {
    throw new Error("Object Storage cleanup did not remove the probe object");
  }

  console.log("PASS storage-cleanup: probe object deleted");
}

async function main(): Promise<void> {
  await verifyAppServices();
  await verifyAuthProxy();
  await verifyStorageRoundTrip();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
