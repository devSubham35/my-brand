import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

import { getServerEnvironment } from "@/lib/env/server";

const environment = getServerEnvironment();

export const productFiles = new Files({
  adapter: neon({
    bucket: "uploads",
    endpoint: environment.AWS_ENDPOINT_URL_S3,
    region: environment.AWS_REGION,
    accessKeyId: environment.AWS_ACCESS_KEY_ID,
    secretAccessKey: environment.AWS_SECRET_ACCESS_KEY,
  }),
});
