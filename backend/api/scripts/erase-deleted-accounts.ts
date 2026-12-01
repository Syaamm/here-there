/**
 * One-off clean-up: accounts that were deleted before deletion became a complete wipe are still there as bare rows ("Deleted user").
 * This erases them for good, with the same rules as a new deletion (see src/account/erase-user.ts): messages, reports about or by them,
 * plans they hosted, appeals, warnings. The audit log stays. This cannot be undone. It only counts what it would erase unless you add --apply.
 * Usage: npm run build -w @here-there/api && node dist/scripts/erase-deleted-accounts.js          (look)
 *        node dist/scripts/erase-deleted-accounts.js --apply                                       (do it)
 * Run it from backend/api so the server's .env is found (it is not read or printed here).
 */
import { PrismaClient } from '@prisma/client';
import { eraseUser } from '../src/account/erase-user';

const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');

async function main() {
  const gone = await prisma.user.findMany({ where: { state: 'deleted', role: 'user' }, select: { id: true } });
  console.log(`Deleted accounts still in the database: ${gone.length}`);
  if (!apply) return console.log('\nNothing was changed. Add --apply to erase them.');
  let done = 0;
  for (const u of gone) {
    await eraseUser(prisma, u.id);
    done++;
  }
  console.log(`Erased ${done} accounts.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
