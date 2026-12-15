import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// This offline tool only writes replacement settings into a NEW private directory.
// It reads no live secrets and cannot change a database, container or provider.
const destination = resolve(process.argv[2] ?? fileURLToPath(new URL("../.env.cutover", import.meta.url)));
const secret = () => randomBytes(32).toString("hex");
const streamSecret = secret();
const serviceUser = "api-" + randomBytes(8).toString("hex");

function writeSettings(file, settings) {
  const lines = Object.entries(settings).map(([name, value]) => name + "=" + value);
  writeFileSync(resolve(destination, file), lines.join("\n") + "\n", { flag: "wx", mode: 0o600 });
}

try {
  mkdirSync(destination, { mode: 0o700 });
  writeSettings("backend.env", {
    POSTGRES_PASSWORD: secret(),
    JWT_SECRET: secret(),
    JWT_REFRESH_SECRET: secret(),
    BANK_EVENTS_TOKEN: secret(),
    MINIO_ACCESS_KEY: serviceUser,
    MINIO_SECRET_KEY: secret(),
    STREAM_SIGNING_SECRET: streamSecret,
  });
  writeSettings("cache.env", { STREAM_SIGNING_SECRET: streamSecret });
  writeSettings("storage.env", { MINIO_ROOT_PASSWORD: secret() });
  console.log("Prepared private backend, cache and storage overrides. TMDB requires a provider-issued replacement.");
} catch (error) {
  console.error(error.code === "EEXIST"
    ? "Destination already exists. Existing credentials were preserved."
    : "Preparation failed. Use a new private directory for a complete set.");
  process.exitCode = 1;
}
