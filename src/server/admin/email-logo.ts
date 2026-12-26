import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function emailLogo(width: number) {
  const logo = await readFile(join(process.cwd(), "public/brand-assets/email-logo.png")).catch(() => null);
  const cid = "logo@brosmakhana";
  return {
    attachments: logo ? [{ filename: "bros-makhana.png", content: logo, cid, contentType: "image/png" }] : [],
    html: logo
      ? `<img src="cid:${cid}" width="${width}" height="${Math.round(width * 0.6)}" alt="BROS MAKHANA" style="display:block;border:0;color:#fff6e5">`
      : "BROS MAKHANA",
  };
}
