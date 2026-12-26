import { beforeEach, expect, it, vi } from "vitest";
import { githubAccounts } from "@/db/schema";
import { syncUserInstallations } from "./accounts";

const { insert, paginate } = vi.hoisted(() => ({ insert: vi.fn(), paginate: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("./session", () => ({}));
vi.mock("octokit", () => ({
  Octokit: class {
    paginate = paginate;
  },
  RequestError: class extends Error {},
}));
vi.mock("@/db", () => {
  // Only the user's own GitHub sign-in row exists; every githubAccounts lookup misses.
  const select = () => ({
    from: (table: unknown) => ({
      where: async () => (table === githubAccounts ? [] : [{ accessToken: "token", githubId: "1" }]),
    }),
  });
  insert.mockImplementation(() => ({
    values: () => ({ returning: async () => [{ id: 1 }], onConflictDoNothing: async () => {} }),
  }));
  return { db: { select, insert, delete: () => ({ where: async () => {} }) } };
});

beforeEach(() => insert.mockClear());

const installation = (id: number, type: string) => ({ id: 100 + id, account: { id, login: `account-${id}`, type, avatar_url: "" } });

it("keeps the user's own account and their orgs", async () => {
  paginate.mockResolvedValue([installation(1, "User"), installation(2, "Organization")]);
  await syncUserInstallations("user");
  expect(insert.mock.calls.filter(([table]) => table === githubAccounts)).toHaveLength(2);
});

it("ignores another person's account the user only collaborates on", async () => {
  paginate.mockResolvedValue([installation(3, "User")]);
  await syncUserInstallations("user");
  expect(insert).not.toHaveBeenCalled();
});
