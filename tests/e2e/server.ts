/**
 * Starts the real Hunter server (production build) for the end-to-end tests, wired to:
 *  - a throwaway sign-in database, and
 *  - a fake Google token endpoint (Google's real one only accepts real codes).
 * Next runs inside this process, so nothing outlives the tests.
 * Set E2E_SKIP_BUILD=1 to reuse the last production build.
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import type { TestProject } from "vitest/node";

export const APP_PORT = 3107;
export const GOOGLE_PORT = 3108;
const ROOT = path.resolve(import.meta.dirname, "../..");

const servers: http.Server[] = [];
let closeNext: (() => Promise<void>) | undefined;
let dir = "";

declare module "vitest" {
  export interface ProvidedContext {
    baseUrl: string;
    googleUrl: string;
  }
}

const listen = (server: http.Server, port: number) =>
  new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      servers.push(server);
      resolve();
    });
  });

export default async function setup(project: TestProject) {
  try {
    if (process.env.E2E_SKIP_BUILD !== "1") execSync("npx next build", { cwd: ROOT, stdio: "inherit" });

    dir = fs.mkdtempSync(path.join(os.tmpdir(), "hunter-e2e-"));
    const baseUrl = `http://localhost:${APP_PORT}`;
    const googleUrl = `http://127.0.0.1:${GOOGLE_PORT}`;

    // Fake Google: answers a code with the ID token the test queued for it, and records each request.
    const queued = new Map<string, unknown>();
    const seen: unknown[] = [];
    await listen(
      http.createServer((req, res) => {
        let body = "";
        req.on("data", (c) => (body += c));
        req.on("end", () => {
          if (req.url === "/queue" && req.method === "POST") {
            const { code, response } = JSON.parse(body);
            queued.set(code, response);
            return res.end("ok");
          }
          if (req.url === "/seen") return res.end(JSON.stringify(seen));
          const form = Object.fromEntries(new URLSearchParams(body));
          seen.push(form);
          const out = queued.get(form.code) ?? { error: "invalid_grant", error_description: "Unknown code" };
          res.writeHead("error" in (out as object) ? 400 : 200, { "content-type": "application/json" });
          res.end(JSON.stringify(out));
        });
      }),
      GOOGLE_PORT,
    );

    Object.assign(process.env, {
      HUNTER_DB_URL: `file:${path.join(dir, "e2e.db")}`,
      TURSO_DATABASE_URL: "",
      GOOGLE_CLIENT_ID: "e2e-client.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: "e2e-secret",
      GOOGLE_TOKEN_URL: `${googleUrl}/token`,
      GOOGLE_ALLOWED_DOMAIN: "",
      PUBLIC_URL: baseUrl,
    });
    const { default: next } = await import("next");
    const app = next({ dev: false, dir: ROOT, hostname: "localhost", port: APP_PORT });
    await app.prepare();
    closeNext = () => app.close();
    const handle = app.getRequestHandler();
    await listen(
      http.createServer((req, res) => handle(req, res)),
      APP_PORT,
    );

    project.provide("baseUrl", baseUrl);
    project.provide("googleUrl", googleUrl);
  } catch (e) {
    await teardown();
    throw e;
  }
}

export async function teardown() {
  await Promise.all(
    servers.splice(0).map((s) => {
      s.closeAllConnections();
      return new Promise((r) => s.close(r));
    }),
  );
  await closeNext?.();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
}
