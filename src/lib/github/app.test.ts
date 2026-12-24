import { generateKeyPairSync } from "node:crypto";
import { expect, it, vi } from "vitest";

it("does not print GitHub's deprecation warnings, which contain the repo URL", async () => {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  vi.stubEnv("GITHUB_APP_ID", "1");
  vi.stubEnv("GITHUB_APP_PRIVATE_KEY", privateKey.export({ type: "pkcs8", format: "pem" }).toString());
  vi.stubGlobal("fetch", async (url: string) =>
    Response.json(
      url.includes("access_tokens") ? { token: "t", expires_at: "2099-01-01T00:00:00Z", permissions: {} } : { sha: "s" },
      { headers: { deprecation: "true" } },
    ),
  );
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const { installationOctokit } = await import("./app");
  const octokit = await installationOctokit(1);
  await octokit.request("GET /repos/{owner}/{repo}/commits/{ref}", { owner: "secret", repo: "secret", ref: "main" });
  expect(warn).not.toHaveBeenCalled();
});
