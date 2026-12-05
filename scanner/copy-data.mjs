// Copies scan results into public/data so the raw JSON is downloadable from the site.
import { cp, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(ROOT, "public", "data");
await mkdir(out, { recursive: true });
await cp(path.join(ROOT, "data", "latest.json"), path.join(out, "latest.json"));
if (existsSync(path.join(ROOT, "data", "history"))) {
  await cp(path.join(ROOT, "data", "history"), path.join(out, "history"), { recursive: true });
}
console.log("Copied scan data to public/data");
