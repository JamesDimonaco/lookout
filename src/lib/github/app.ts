import { App, Octokit } from "octokit";

// Reads process.env directly (not src/env.ts) so scripts/scan.ts can run outside Next.
const appId = process.env.GITHUB_APP_ID;
const privateKey = process.env.GITHUB_APP_PRIVATE_KEY;
if (!appId || !privateKey) throw new Error("GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY must be set");

// Octokit warns about deprecated endpoints with the full repo URL, and the scan's log is public.
const silent = { debug() {}, info() {}, warn() {}, error() {} };
const app = new App({
  appId,
  privateKey: privateKey.replace(/\\n/g, "\n"),
  Octokit: Octokit.defaults({ request: { log: silent } }),
});

export function installationOctokit(installationId: number) {
  return app.getInstallationOctokit(installationId);
}

export type InstallationOctokit = Awaited<ReturnType<typeof installationOctokit>>;
