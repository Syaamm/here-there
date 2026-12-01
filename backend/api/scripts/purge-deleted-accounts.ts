/**
 * One-off clean-up: removes the safety reports that involve deleted accounts, and the messages that were kept only as evidence for them.
 *   - reports whose reporter is a deleted account, or whose target is a deleted account (targetType "user"),
 *     or whose target is a message sent by a deleted account;
 *   - the messages of deleted accounts that were kept only because they were reported (once those reports are gone).
 * It does NOT touch the deleted account rows, the audit log, or reports about activities and trips.
 * This cannot be undone. It only reports what it would remove unless you add --apply.
 * Usage: npm run build -w @here-there/api && node dist/scripts/purge-deleted-accounts.js          (look)
 *        node dist/scripts/purge-deleted-accounts.js --apply                                       (do it)
 * Run it from backend/api so the server's .env is found (it is not read or printed here).
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');

async function main() {
  const gone = (await prisma.user.findMany({ where: { state: 'deleted' }, select: { id: true } })).map((u) => u.id);
  console.log(`Deleted accounts: ${gone.length}`);
  if (!gone.length) return;

  const goneMessages = (await prisma.message.findMany({ where: { senderId: { in: gone } }, select: { id: true } })).map((m) => m.id);
  const where = {
    OR: [
      { reporterId: { in: gone } },
      { targetType: 'user', targetId: { in: gone } },
      { targetType: 'message', targetId: { in: goneMessages } },
    ],
  };
  const reports = await prisma.report.findMany({ where, select: { id: true, status: true } });
  const byStatus: Record<string, number> = {};
  for (const r of reports) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
  console.log(`Reports to remove: ${reports.length}`, byStatus);

  const appeals = await prisma.userWarning.count({ where: { reportId: { in: reports.map((r) => r.id) } } });
  console.log(`Warnings (to people who are still active) given on those reports: ${appeals} (kept; their report link will be emptied)`);

  if (!apply) {
    // messages left over once the reports are gone: kept only as evidence, so they would go too
    const keep = new Set(
      (await prisma.report.findMany({ where: { targetType: 'message', targetId: { in: goneMessages }, NOT: { id: { in: reports.map((r) => r.id) } } }, select: { targetId: true } })).map((r) => r.targetId),
    );
    const evidence = (await prisma.report.findMany({ where: { ...where, targetType: 'message' }, select: { targetId: true } })).map((r) => r.targetId).filter((id) => !keep.has(id));
    console.log(`Evidence messages to remove: ${new Set(evidence).size}`);
    console.log('\nNothing was changed. Add --apply to do it.');
    return;
  }

  const ids = reports.map((r) => r.id);
  const evidence = [...new Set((await prisma.report.findMany({ where: { id: { in: ids }, targetType: 'message' }, select: { targetId: true } })).map((r) => r.targetId))];
  const [, , msgs, dels] = await prisma.$transaction([
    prisma.userWarning.updateMany({ where: { reportId: { in: ids } }, data: { reportId: null } }),
    prisma.report.deleteMany({ where: { id: { in: ids } } }),
    // only messages of deleted accounts that no remaining report points at
    prisma.message.deleteMany({ where: { id: { in: evidence }, senderId: { in: gone } } }),
    prisma.user.count({ where: { state: 'deleted' } }),
  ]);
  console.log(`Removed ${ids.length} reports and ${msgs.count} evidence messages. Deleted accounts left in place: ${dels}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
