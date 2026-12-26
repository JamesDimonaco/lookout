import { db } from "@/db";
import { githubAccounts } from "@/db/schema";
import { publicErrorLabel } from "@/lib/format";
import { runSync } from "@/lib/sources/run";
import { scannerSource } from "@/lib/sources/scanner";

// Without a listener, a dropped idle connection ends the scan and prints the database host and user.
db.$client.on("error", (e) => console.error(publicErrorLabel(e)));

async function main() {
  const accounts = await db.select().from(githubAccounts);
  for (const account of accounts) {
    try {
      const { summary } = await runSync(scannerSource, account);
      console.log(`account ${account.id}: ${summary}`);
    } catch (e) {
      process.exitCode = 1;
      console.error(`account ${account.id}: ${publicErrorLabel(e)}`);
    }
  }
}

main().catch((e: unknown) => {
  process.exitCode = 1;
  console.error(publicErrorLabel(e));
});
