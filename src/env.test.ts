import { beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("DATABASE_URL", "postgres://localhost/lookout");
  vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("GITHUB_CLIENT_ID", "id");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "secret");
  vi.stubEnv("CRON_SECRET", "x".repeat(16));
});

it.each([undefined, "", " , "])("refuses to start with an empty allowlist (%j)", async (value) => {
  vi.stubEnv("ALLOWED_GITHUB_LOGINS", value);
  await expect(import("./env")).rejects.toThrow("ALLOWED_GITHUB_LOGINS");
});

it("reads the allowlist lowercased and trimmed", async () => {
  vi.stubEnv("ALLOWED_GITHUB_LOGINS", "Octocat, hubot ,");
  const { env } = await import("./env");
  expect(env.ALLOWED_GITHUB_LOGINS).toEqual(["octocat", "hubot"]);
});
