import { DrizzleQueryError } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import type { GithubAccount } from "@/db/schema";
import { scannerSource } from "./scanner";

const { request, rows } = vi.hoisted(() => ({
  request: vi.fn(),
  rows: [{ id: 7, name: "secret-repo", defaultBranch: "main", lastScannedSha: "same" as string | null }],
}));

vi.mock("@/lib/github/app", () => ({ installationOctokit: async () => ({ request }) }));
vi.mock("@/db", () => ({
  db: {
    select: () => ({
      from: () => ({ where: async () => rows }),
    }),
  },
}));

const account = { id: 1, login: "secret-org", installationId: 1 } as GithubAccount;

// The scan runs in GitHub Actions on a public repo, so anyone can read what it logs.
it("logs a failed repo by id, without its name or the error text", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  request.mockRejectedValue(new Error("Failed query: insert params: secret-repo/src/secret-file.ts"));
  await expect(scannerSource.sync(account)).rejects.toThrow("secret-repo: Failed query");
  const output = log.mock.calls.flat().join(" ");
  expect(output).toContain("repo 7");
  expect(output).not.toContain("secret");
});

it("returns the full reason for sync_runs when only some repos fail", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  request.mockResolvedValueOnce({ data: { sha: "same" } }).mockRejectedValueOnce(
    // Drizzle puts the whole statement and every parameter in the message, and the reason in the cause.
    new DrizzleQueryError("insert".padEnd(100_000, "x"), [], new Error("boom".padEnd(1000, "!"))),
  );
  rows.push({ id: 8, name: "other-repo", defaultBranch: "main", lastScannedSha: null });
  expect(await scannerSource.sync(account)).toEqual({
    summary: "0 scanned, 1 unchanged, 1 failed, 0 refs",
    error: `other-repo: ${"boom".padEnd(300, "!")}`,
  });
});

it("keeps GitHub's own reason, not the vague cause under it", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  request.mockRejectedValue(new Error("getaddrinfo ENOTFOUND api.github.com", { cause: new TypeError("fetch failed") }));
  await expect(scannerSource.sync(account)).rejects.toThrow("ENOTFOUND api.github.com");
});
