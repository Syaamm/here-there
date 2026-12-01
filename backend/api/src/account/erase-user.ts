import type { Prisma, PrismaClient } from '@prisma/client';

/**
 * Wipes a person from the database for good: their account, profile and photos, sign-in and identity-check data, messages, the plans they
 * hosted (with everything inside them), their place in other people's plans, every report they sent or that is about them (or about
 * their messages and plans), their appeals, warnings, attendance notes and reliability record.
 *
 * What stays, on purpose: the audit log (it holds the person's id and what staff did, no personal details), the anti-abuse list of
 * banned identities, and notes other people wrote that merely mention them. Nothing here can be undone.
 *
 * Call it after the people who were counting on them have been told (cancel, leave, withdraw), as the account deletion does.
 */
export async function eraseUser(prisma: Pick<PrismaClient, '$transaction'>, id: string) {
  await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const [acts, trips, msgs] = await Promise.all([
        tx.activity.findMany({ where: { hostId: id }, select: { id: true } }),
        tx.trip.findMany({ where: { hostId: id }, select: { id: true } }),
        tx.message.findMany({ where: { senderId: id }, select: { id: true } }),
      ]);
      const actIds = acts.map((a) => a.id);
      const tripIds = trips.map((t) => t.id);
      const msgIds = msgs.map((m) => m.id);

      // reports: the ones they sent, and the ones about them, their messages and their plans
      const reports = await tx.report.findMany({
        where: { OR: [{ reporterId: id }, { targetType: 'user', targetId: id }, { targetType: 'message', targetId: { in: msgIds } }, { targetType: 'activity', targetId: { in: actIds } }, { targetType: 'trip', targetId: { in: tripIds } }] },
        select: { id: true },
      });
      const reportIds = reports.map((r) => r.id);
      // warnings given to other people on those reports stay, without the link to a report that is gone
      await tx.userWarning.updateMany({ where: { reportId: { in: reportIds } }, data: { reportId: null } });
      await tx.appeal.deleteMany({ where: { kind: 'report', targetId: { in: reportIds } } });
      await tx.report.deleteMany({ where: { id: { in: reportIds } } });

      // attendance notes about them, by them, or about plans they hosted (the proofs go with them)
      await tx.attendanceMark.deleteMany({ where: { OR: [{ userId: id }, { markedById: id }, { targetId: { in: [...actIds, ...tripIds] } }] } });

      // chats: every message, and the one-to-one chats (their messages go with the chat)
      await tx.message.deleteMany({ where: { senderId: id } });
      await tx.conversation.deleteMany({ where: { OR: [{ userAId: id }, { userBId: id }] } });

      // their trip polls and notes in other people's trips, and saved request keys
      await tx.tripPoll.deleteMany({ where: { createdById: id } });
      await tx.tripItem.deleteMany({ where: { createdById: id } });
      await tx.idempotencyKey.deleteMany({ where: { userId: id } });

      // their place in plans (the plans they host are removed below, with their chats, polls and members)
      await tx.activityMembership.deleteMany({ where: { userId: id } });
      await tx.activityRequest.deleteMany({ where: { applicantId: id } });
      await tx.tripMembership.deleteMany({ where: { userId: id } });
      await tx.tripApplication.deleteMany({ where: { applicantId: id } });
      await tx.activity.deleteMany({ where: { hostId: id } });
      await tx.trip.deleteMany({ where: { hostId: id } });

      // the account itself: profile, photos, sign-in data, identity checks, notifications, appeals, warnings, reliability, sessions … go with it
      await tx.user.delete({ where: { id } });
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}
