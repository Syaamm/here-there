import { Body, Controller, Get, Injectable, Ip, Param, Post, Query } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { checkPassword } from '../common/password';
import { z } from 'zod';
import { AuditService } from '../common/audit.service';
import { afterKeyset, beforeKeyset, decodeKeyset, pageLimit, sliceKeyset, pageOf } from '../common/paging';
import { CurrentUser, Perm, Public, Staff } from '../common/auth';
import { EmailService } from '../common/email.service';
import { REVIEW_WINDOW_DAYS } from '../common/constants';
import { E } from '../common/errors';
import { liftBans } from '../common/identity';
import { PrismaService } from '../common/prisma.service';
import { RateLimiter } from '../common/rate-limiter';
import { contentProblem, parse } from '../common/validate';
import { NotificationsService } from '../notifications/notifications.service';
import { VerificationService } from '../verification/verification.service';
import { ProofsService } from './proofs.controller';

const messageSchema = z.string().trim().min(10, 'Please say a little more (at least a sentence)').max(1000);
/** Photos sent earlier with PUT /v1/me/proofs (a chat screenshot, say): up to 3. */
const proofIds = z.array(z.string().min(1)).max(3).optional().describe('ids of photos sent with PUT /v1/me/proofs, up to 3 (a screenshot of a chat, say)');
export const createSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('verification'), message: messageSchema, proofIds }),
  z.object({ kind: z.literal('removal'), targetType: z.enum(['activity', 'trip']), targetId: z.string().min(1), message: messageSchema, proofIds }),
  z.object({ kind: z.literal('report'), targetId: z.string().min(1), message: messageSchema, proofIds }),
  z.object({ kind: z.literal('warning'), targetId: z.string().min(1), message: messageSchema, proofIds }),
  z.object({ kind: z.literal('message'), targetId: z.string().min(1), message: messageSchema, proofIds }),
]);
const suspensionSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200), message: messageSchema });
const decisionSchema = z.object({ decision: z.enum(['uphold', 'reject']), note: z.string().trim().min(3, 'Write a short note the person will see').max(500) });

const replySchema = z.object({ message: z.string().trim().min(2, 'Write a short message').max(1000) });

const STAFF = ['staff', 'admin'];
/** After a suspension appeal the person may ask again no sooner than this. */
const SUSPENSION_COOLDOWN_DAYS = 30;

const WORDS: Record<string, string> = { verification: 'identity check', suspension: 'suspension', removal: 'removed listing', report: 'decision on a report about you', warning: 'warning', message: 'removed message' };

/**
 * Appeals (spec 4.3, 9.4, 17): a person asking staff to look at a decision again. Three kinds: a rejected identity check, a
 * suspension, and an activity or trip that staff removed. Each can be appealed once per decision. A moderator decides, and
 * the person is always told the outcome with a short note. (A declined join request is handled between the person and
 * the host: see POST activities/:id/appeal and trips/:id/appeal.)
 */
@Injectable()
export class AppealsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly verification: VerificationService,
    private readonly email: EmailService,
    private readonly limiter: RateLimiter,
    private readonly proofs: ProofsService,
  ) {}

  /** A new appeal: every admin is told, and the staff who work on reports. */
  private async tell(_userId: string, kind: string) {
    const people = await this.prisma.user.findMany({ where: { role: { in: ['admin', 'staff'] }, state: 'active' }, select: { id: true, role: true, staffPermissions: true } });
    const to: string[] = [];
    for (const p of people) {
      if (p.role === 'admin') to.push(p.id);
      else if (kind !== 'verification' && p.staffPermissions.includes('reports')) to.push(p.id);
    }
    await this.notifications.notifyMany(to, 'appeal_new', 'A new appeal', `Someone asked for a ${WORDS[kind] ?? kind} to be looked at again.`, {}).catch(() => undefined);
  }

  private clean(message: string) {
    const bad = contentProblem(message);
    if (bad) throw E.badRequest('CONTENT_REJECTED', bad);
    return message;
  }

  async create(me: User, body: unknown) {
    const dto = parse(createSchema, body);
    this.clean(dto.message);
    this.limiter.hit(`appeal:${me.id}`, 5, 24 * 3600 * 1000);
    const photos = await this.proofs.claimable(me.id, dto.proofIds); // checked first, so nothing is half sent
    if (await this.prisma.appeal.findFirst({ where: { userId: me.id, state: 'open' } })) throw E.conflict('APPEAL_OPEN', 'You already have an appeal waiting for a decision');

    let targetType: string | null = null;
    let targetId: string | null = null;
    if (dto.kind === 'verification') {
      const check = await this.prisma.verificationCheck.findFirst({ where: { userId: me.id }, orderBy: { createdAt: 'desc' } });
      if (me.eligibility !== 'rejected' || !check || check.eligibility !== 'rejected' || ['superseded', 'cancelled'].includes(check.rejectionReason ?? ''))
        throw E.conflict('NOTHING_TO_APPEAL', 'There is no rejected identity check to appeal');
      targetType = 'verification_check';
      targetId = check.id;
    } else if (dto.kind === 'report') {
      // the person a report is ABOUT can ask for a review once, after staff took a decision (a person who reports cannot appeal)
      const rep = await this.prisma.report.findUnique({ where: { id: dto.targetId } });
      if (!rep || rep.status !== 'resolved' || rep.reporterId === me.id || !(await this.about(rep, me.id))) throw E.conflict('NOTHING_TO_APPEAL', 'There is no decision about you to appeal');
      targetType = 'report';
      targetId = rep.id;
    } else if (dto.kind === 'warning') {
      const w = await this.prisma.userWarning.findUnique({ where: { id: dto.targetId } });
      if (!w || w.userId !== me.id || w.withdrawnAt) throw E.conflict('NOTHING_TO_APPEAL', 'There is no warning of yours to appeal');
      // a general warning (sent from the profile, not on a report or a message) has no review
      if (!w.reportId && !w.messageId) throw E.conflict('NOTHING_TO_APPEAL', 'This is a general warning and cannot be appealed');
      targetType = 'warning';
      targetId = w.id;
    } else if (dto.kind === 'message') {
      const m = await this.prisma.message.findUnique({ where: { id: dto.targetId } });
      if (!m || m.senderId !== me.id || m.moderationState !== 'removed' || !m.removedBy) throw E.conflict('NOTHING_TO_APPEAL', 'Only a message of yours that a moderator removed can be appealed');
      targetType = 'message';
      targetId = m.id;
    } else {
      const row =
        dto.targetType === 'activity'
          ? await this.prisma.activity.findUnique({ where: { id: dto.targetId }, select: { hostId: true, status: true, cancelledAt: true } })
          : await this.prisma.trip.findUnique({ where: { id: dto.targetId }, select: { hostId: true, status: true, cancelledAt: true } });
      // only a listing that STAFF took down (the host's own cancellation leaves a time stamp) can be appealed, and only by its host
      if (!row || row.hostId !== me.id || row.status !== 'cancelled' || row.cancelledAt) throw E.conflict('NOTHING_TO_APPEAL', 'Only a listing that staff removed can be appealed');
      targetType = dto.targetType;
      targetId = dto.targetId;
    }
    if (await this.prisma.appeal.findFirst({ where: { userId: me.id, kind: dto.kind, targetId } })) throw E.conflict('ALREADY_APPEALED', 'This decision was already appealed once');
    // one review for each decision: a report, the warning it gave and the message it hid are one decision, however it is asked for
    if (['report', 'warning', 'message'].includes(dto.kind) && targetId) {
      const reportId =
        dto.kind === 'report' ? targetId
        : dto.kind === 'warning' ? (await this.prisma.userWarning.findUnique({ where: { id: targetId }, select: { reportId: true } }))?.reportId
        : (await this.prisma.report.findFirst({ where: { targetType: 'message', targetId, status: 'resolved' }, orderBy: { createdAt: 'desc' }, select: { id: true } }))?.id;
      if (reportId) {
        // the 7 days to ask are counted from the decision; after that it stands as decided (confirmed)
        const decided = (await this.prisma.report.findUnique({ where: { id: reportId }, select: { resolvedAt: true } }))?.resolvedAt;
        if (decided && Date.now() - +decided > REVIEW_WINDOW_DAYS * 86_400_000) throw E.conflict('NOTHING_TO_APPEAL', `The ${REVIEW_WINDOW_DAYS} days to ask for a review of this decision are over, so it is confirmed`);
        const warnIds = (await this.prisma.userWarning.findMany({ where: { userId: me.id, reportId }, select: { id: true } })).map((w) => w.id);
        const msgId = (await this.prisma.report.findUnique({ where: { id: reportId }, select: { targetType: true, targetId: true } }).then((r) => (r?.targetType === 'message' ? r.targetId : null))) ?? '';
        if (await this.prisma.appeal.findFirst({ where: { userId: me.id, kind: { in: ['report', 'warning', 'message'] }, targetId: { in: [reportId, msgId, ...warnIds] } } })) throw E.conflict('ALREADY_APPEALED', 'This decision was already appealed once');
      }
    }
    const a = await this.prisma.appeal.create({ data: { userId: me.id, kind: dto.kind, targetType, targetId, message: dto.message } });
    await this.proofs.attach(photos, { appealId: a.id });
    await this.audit.log(me.id, 'appeal.create', 'appeal', a.id, { kind: dto.kind, photos: photos.length });
    await this.tell(me.id, a.kind);
    return { ...this.dto(a), proofs: photos };
  }

  /** Is this report about the person: the user reported, the sender of the message, or the host of the listing? */
  private async about(r: { targetType: string; targetId: string }, userId: string) {
    if (r.targetType === 'user') return r.targetId === userId;
    if (r.targetType === 'message') return (await this.prisma.message.findUnique({ where: { id: r.targetId }, select: { senderId: true } }))?.senderId === userId;
    const row = r.targetType === 'activity' ? await this.prisma.activity.findUnique({ where: { id: r.targetId }, select: { hostId: true } }) : r.targetType === 'trip' ? await this.prisma.trip.findUnique({ where: { id: r.targetId }, select: { hostId: true } }) : null;
    return row?.hostId === userId;
  }

  /** A suspended person cannot sign in, so this one proves who they are with their email and password instead. */
  async createSuspension(body: unknown, ip: string) {
    const dto = parse(suspensionSchema, body);
    this.limiter.hit(`appeal-suspension:${ip}:${dto.email}`, 10, 15 * 60 * 1000);
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await checkPassword(dto.password, user.passwordHash))) throw E.unauthorized('INVALID_CREDENTIALS', 'Email or password is incorrect');
    if (user.state !== 'suspended') throw E.conflict('NOTHING_TO_APPEAL', 'This account is not suspended');
    this.clean(dto.message);
    if (await this.prisma.appeal.findFirst({ where: { userId: user.id, kind: 'suspension', state: 'open' } })) throw E.conflict('APPEAL_OPEN', 'You already have an appeal waiting for a decision');
    const since = new Date(Date.now() - SUSPENSION_COOLDOWN_DAYS * 86_400_000);
    if (await this.prisma.appeal.findFirst({ where: { userId: user.id, kind: 'suspension', createdAt: { gt: since } } }))
      throw E.conflict('ALREADY_APPEALED', `You can appeal a suspension once every ${SUSPENSION_COOLDOWN_DAYS} days`);
    const a = await this.prisma.appeal.create({ data: { userId: user.id, kind: 'suspension', message: dto.message } });
    await this.audit.log(user.id, 'appeal.create', 'appeal', a.id, { kind: 'suspension' });
    await this.tell(user.id, 'suspension');
    return { id: a.id, state: a.state };
  }

  async mine(me: User, limitRaw?: string, cursorRaw?: string) {
    const page = await pageOf((a) => this.prisma.appeal.findMany({ ...a, include: { thread: { orderBy: { createdAt: 'asc' } } } }), { limit: pageLimit(limitRaw, 20), cursor: cursorRaw, where: { userId: me.id } });
    const photos = await this.proofs.idsFor('appealId', page.items.map((a) => a.id));
    // a review of a warning or a hidden message belongs to the decision (report) that gave it: shown there, not as a separate request
    const warnIds = page.items.filter((a) => a.kind === 'warning' && a.targetId).map((a) => a.targetId!);
    const msgIds = page.items.filter((a) => a.kind === 'message' && a.targetId).map((a) => a.targetId!);
    const [warns, reps] = await Promise.all([
      warnIds.length ? this.prisma.userWarning.findMany({ where: { id: { in: warnIds } }, select: { id: true, reportId: true } }) : [],
      msgIds.length ? this.prisma.report.findMany({ where: { targetType: 'message', targetId: { in: msgIds }, status: 'resolved' }, select: { id: true, targetId: true } }) : [],
    ]);
    const reportOf = new Map<string, string>([...warns.filter((w) => w.reportId).map((w): [string, string] => [w.id, w.reportId!]), ...reps.map((r): [string, string] => [r.targetId, r.id])]);
    return { items: page.items.map((a) => ({ ...this.dto(a), reportId: a.kind === 'report' ? a.targetId : (reportOf.get(a.targetId ?? '') ?? null), proofs: photos.get(a.id) ?? [], thread: a.thread.map((m) => ({ id: m.id, fromStaff: m.fromStaff, body: m.body, createdAt: m.createdAt })) })), nextCursor: page.nextCursor };
  }

  /** The person answers a question staff asked, while the appeal is still open. */
  async userReply(me: User, id: string, body: unknown) {
    const { message } = parse(replySchema, body);
    const a = await this.prisma.appeal.findUnique({ where: { id } });
    if (!a || a.userId !== me.id) throw E.notFound('Appeal');
    if (a.state !== 'open') throw E.conflict('APPEAL_DECIDED', 'This appeal was already decided');
    this.clean(message);
    const m = await this.prisma.appealMessage.create({ data: { appealId: id, fromStaff: false, authorId: me.id, body: message } });
    await this.audit.log(me.id, 'appeal.user_reply', 'appeal', id, { kind: a.kind });
    return { id: m.id };
  }

  /** Staff write to the person before deciding: to ask a question or say what is missing. The person is told. */
  async staffReply(actor: User, id: string, body: unknown) {
    const { message } = parse(replySchema, body);
    const a = await this.prisma.appeal.findUnique({ where: { id } });
    if (!a) throw E.notFound('Appeal');
    if (a.state !== 'open') throw E.conflict('APPEAL_DECIDED', 'This appeal was already decided');
    if (a.userId === actor.id) throw E.forbidden('OWN_APPEAL', 'You cannot answer your own appeal');
    if (a.kind === 'verification' && actor.role !== 'admin') throw E.forbidden('FORBIDDEN', 'Identity appeals are handled by an admin');
    const m = await this.prisma.appealMessage.create({ data: { appealId: id, fromStaff: true, authorId: actor.id, body: message } });
    await this.audit.log(actor.id, 'appeal.reply', 'appeal', id, { kind: a.kind, userId: a.userId });
    const title = 'A moderator replied to your appeal';
    await this.notifications.notify(a.userId, 'appeal_reply', title, message, { appealId: id, ...(a.kind === 'report' && a.targetId ? { reportId: a.targetId } : {}) }).catch(() => undefined);
    if (a.kind === 'suspension') {
      // a suspended person cannot open the app: the question goes by email
      const u = await this.prisma.user.findUnique({ where: { id: a.userId }, select: { email: true } });
      if (u) await this.email.send(u.email, title, message).catch(() => undefined);
    }
    return { id: m.id };
  }

  /** What the person sees: their words, the state and the moderator's note. Never who decided. */
  private dto(a: { id: string; kind: string; targetType: string | null; targetId: string | null; message: string; state: string; decision: string | null; createdAt: Date; decidedAt: Date | null }) {
    return { id: a.id, kind: a.kind, what: WORDS[a.kind] ?? a.kind, targetType: a.targetType, targetId: a.targetId, message: a.message, state: a.state, decision: a.decision, createdAt: a.createdAt, decidedAt: a.decidedAt };
  }

  // ---------------------------------------------------------------- staff
  async queue(actor: User, state: string, limitRaw?: string, cursorRaw?: string, pageRaw?: string, qRaw?: string, reportId?: string) {
    const size = pageLimit(limitRaw, 100, 200);
    const include = { thread: { orderBy: { createdAt: 'asc' as const } }, user: { select: { id: true, email: true, state: true, eligibility: true, profile: { select: { displayName: true } } } } };
    // a search: the person's name, email or id, or what they wrote in the appeal
    const needle = qRaw?.trim().slice(0, 80);
    // one report's appeal (the report page shows it under the decision): whatever state it is in
    // (a review of the warning it gave or the message it hid is part of the same decision, so it shows there too)
    let linked: string[] = [];
    if (reportId) {
      const [warns, rep] = await Promise.all([this.prisma.userWarning.findMany({ where: { reportId }, select: { id: true } }), this.prisma.report.findUnique({ where: { id: reportId }, select: { targetType: true, targetId: true } })]);
      linked = [reportId, ...warns.map((w) => w.id), ...(rep?.targetType === 'message' ? [rep.targetId] : [])];
    }
    const where: Prisma.AppealWhereInput = {
      ...(reportId ? { kind: { in: ['report', 'warning', 'message'] }, targetId: { in: linked } } : { state }),
      user: { state: { not: 'deleted' } }, // a deleted account's appeal is not shown (nor counted) any more
      ...(needle && { AND: [{ OR: [{ user: { OR: [{ email: { contains: needle, mode: 'insensitive' } }, { profile: { displayName: { contains: needle, mode: 'insensitive' } } }, { id: needle }] } }, { message: { contains: needle, mode: 'insensitive' } }] }] }),
    };
    // numbered pages ("Page 1 / 10"): newest first
    let paging: { page: number; pages: number; total: number; pageSize: number } | null = null;
    let found;
    if (pageRaw) {
      const pageSize = pageLimit(limitRaw, 20, 50);
      const total = await this.prisma.appeal.count({ where });
      const pages = Math.max(1, Math.ceil(total / pageSize));
      const page = Math.min(pages, Math.max(1, Math.floor(Number(pageRaw)) || 1));
      const dir = 'desc'; // newest first, in every state
      found = { items: await this.prisma.appeal.findMany({ where, include, orderBy: [{ createdAt: dir }, { id: dir }], skip: (page - 1) * pageSize, take: pageSize }), nextCursor: null as string | null };
      paging = { page, pages, total, pageSize };
    } else {
      found = await pageOf((a) => this.prisma.appeal.findMany({ ...a, include }), { limit: size, cursor: cursorRaw, where, order: 'asc' });
    }
    const { items: rows, nextCursor } = found;
    const photos = await this.proofs.idsFor('appealId', rows.map((a) => a.id));
    return {
      nextCursor,
      ...(paging ?? {}),
      items: await Promise.all(
        rows.map(async (a) => ({
          ...this.dto(a),
          proofs: photos.get(a.id) ?? [],
          reportId: await this.reportIdOf(a),
          decidedBy: a.decidedBy,
          thread: a.thread.map((m) => ({ id: m.id, fromStaff: m.fromStaff, body: m.body, createdAt: m.createdAt })),
          user: { id: a.user.id, email: a.user.email, displayName: a.user.profile?.displayName ?? null, state: a.user.state, eligibility: a.user.eligibility },
          target: await this.targetInfo(a),
        })),
      ),
    };
  }

  private async targetInfo(a: { kind: string; targetType: string | null; targetId: string | null; userId: string }) {
    if (a.kind === 'verification' && a.targetId) {
      const c = await this.prisma.verificationCheck.findUnique({ where: { id: a.targetId }, select: { rejectionReason: true, method: true, decidedAt: true } });
      return c ? { reason: c.rejectionReason, method: c.method, decidedAt: c.decidedAt } : null;
    }
    if (a.kind === 'removal' && a.targetId) {
      const t = a.targetType === 'trip' ? await this.prisma.trip.findUnique({ where: { id: a.targetId }, select: { title: true } }) : await this.prisma.activity.findUnique({ where: { id: a.targetId }, select: { title: true } });
      return { type: a.targetType, title: t?.title ?? null };
    }
    if (a.kind === 'report' && a.targetId) {
      const r = await this.prisma.report.findUnique({ where: { id: a.targetId }, select: { category: true, targetType: true, resolution: true, assignedTo: true, details: true, status: true, createdAt: true, resolvedAt: true } });
      return r ? { reportCategory: r.category, reportAbout: r.targetType, decidedWith: r.resolution, reportDetails: r.details, reportStatus: r.status, reportedAt: r.createdAt, reportDecidedAt: r.resolvedAt } : null;
    }
    if (a.kind === 'warning' && a.targetId) {
      const w = await this.prisma.userWarning.findUnique({ where: { id: a.targetId }, select: { reason: true, createdAt: true } });
      return w ? { warning: w.reason, at: w.createdAt } : null;
    }
    if (a.kind === 'message' && a.targetId) {
      const m = await this.prisma.message.findUnique({ where: { id: a.targetId }, select: { body: true, removedReason: true } });
      return m ? { message: m.body, removedBecause: m.removedReason } : null;
    }
    if (a.kind === 'suspension') {
      const u = await this.prisma.user.findUnique({ where: { id: a.userId }, select: { suspendedUntil: true } });
      return { suspendedUntil: u?.suspendedUntil ?? null };
    }
    return null;
  }

  /** The report an appeal belongs to: the report itself, the one that gave the warning, or the one about the message that was hidden. */
  private async reportIdOf(a: { kind: string; targetId: string | null }): Promise<string | null> {
    if (!a.targetId) return null;
    if (a.kind === 'report') return a.targetId;
    if (a.kind === 'warning') return (await this.prisma.userWarning.findUnique({ where: { id: a.targetId }, select: { reportId: true } }))?.reportId ?? null;
    if (a.kind === 'message') return (await this.prisma.report.findFirst({ where: { targetType: 'message', targetId: a.targetId, status: 'resolved' }, orderBy: { resolvedAt: 'desc' }, select: { id: true } }))?.id ?? null;
    return null;
  }

  async decide(actor: User, id: string, body: unknown) {
    const { decision, note } = parse(decisionSchema, body);
    const a = await this.prisma.appeal.findUnique({ where: { id } });
    if (!a) throw E.notFound('Appeal');
    if (a.state !== 'open') throw E.conflict('APPEAL_DECIDED', 'This appeal was already decided');
    if (a.userId === actor.id) throw E.forbidden('OWN_APPEAL', 'You cannot decide your own appeal');
    // the person deleted their account: there is nobody left to accept or reject
    const appellant = await this.prisma.user.findUnique({ where: { id: a.userId }, select: { state: true } });
    if (!appellant || appellant.state === 'deleted') throw E.conflict('ACCOUNT_DELETED', 'This account was deleted, so there is nothing to decide');
    if (a.kind === 'verification' && actor.role !== 'admin') throw E.forbidden('FORBIDDEN', 'Identity appeals are decided by an admin');
    // a second pair of eyes: the person who made the decision does not review the appeal of it (an administrator may)
    const earlier =
      a.kind === 'report' ? (await this.prisma.report.findUnique({ where: { id: a.targetId ?? '' }, select: { assignedTo: true } }))?.assignedTo
      : a.kind === 'warning' ? (await this.prisma.userWarning.findUnique({ where: { id: a.targetId ?? '' }, select: { createdById: true } }))?.createdById
      : a.kind === 'message' ? (await this.prisma.message.findUnique({ where: { id: a.targetId ?? '' }, select: { removedBy: true } }))?.removedBy
      : null;
    if (earlier && earlier === actor.id && actor.role !== 'admin') throw E.forbidden('SECOND_REVIEWER', 'Another moderator has to review an appeal of your own decision');

    if (decision === 'uphold') {
      if (a.kind === 'verification') await this.verification.overturnRejection(actor, a.userId, note);
      else if (a.kind === 'suspension') {
        await this.prisma.user.update({ where: { id: a.userId }, data: { state: 'active', suspendedUntil: null } });
        await liftBans(this.prisma, a.userId);
      } else if (a.kind === 'removal' && a.targetId) await this.restoreListing(a.targetType, a.targetId);
      else if (a.kind === 'report' && a.targetId) {
        // The report stays under "Action taken", opened from the appeal: a moderator there either voids it (closes it with no action, so it never counts
        // against the person) or sends it back to be decided again. See changeAfterAppeal. Until then it counts as it did.
        // (nothing changes here)
      } else if (a.kind === 'warning' && a.targetId) {
        const w = await this.prisma.userWarning.update({ where: { id: a.targetId }, data: { withdrawnAt: new Date() } });
        if (w.messageId) await this.prisma.message.updateMany({ where: { id: w.messageId, moderationState: 'removed' }, data: { moderationState: 'ok', removedBy: null, removedReason: null, removedAt: null } });
      } else if (a.kind === 'message' && a.targetId) {
        await this.prisma.message.updateMany({ where: { id: a.targetId, moderationState: 'removed' }, data: { moderationState: 'ok', removedBy: null, removedReason: null, removedAt: null } });
      }
    }
    const now = new Date();
    const claimed = await this.prisma.appeal.updateMany({ where: { id, state: 'open' }, data: { state: decision === 'uphold' ? 'upheld' : 'rejected', decidedBy: actor.id, decision: note, decidedAt: now } });
    if (claimed.count === 0) throw E.conflict('APPEAL_DECIDED', 'This appeal was already decided');
    await this.audit.log(actor.id, `appeal.${decision}`, 'appeal', id, { kind: a.kind, userId: a.userId, note });

    const word = WORDS[a.kind] ?? 'decision';
    const title = decision === 'uphold' ? 'Your appeal was accepted' : 'Your appeal was reviewed';
    const text = decision === 'uphold' ? `We changed our decision about your ${word}. ${note}` : `We looked again at your ${word} and it stands. ${note}`;
    await this.notifications.notify(a.userId, 'appeal_decided', title, text, { appealId: id, ...(a.kind === 'report' && a.targetId ? { reportId: a.targetId } : {}) });
    if (a.kind === 'suspension') {
      // a suspended person cannot open the app, so this one also goes by email
      const u = await this.prisma.user.findUnique({ where: { id: a.userId }, select: { email: true } });
      if (u) await this.email.send(u.email, title, text).catch(() => undefined);
    }
    return { id, state: decision === 'uphold' ? 'upheld' : 'rejected' };
  }

  /**
   * After an accepted appeal, a moderator changes what was done on the report, from the report itself: "void" closes it with no action (nothing
   * counts against the person's reliability), "reopen" puts it back in the queue to be decided again. Either way the warning given on it is
   * withdrawn and a message hidden for it is shown again. Only a decided report with an accepted appeal can be changed, and only once.
   */
  async changeAfterAppeal(actor: User, reportId: string, body: unknown) {
    const { mode, note } = parse(z.object({ mode: z.enum(['void', 'reopen']), note: z.string().trim().max(500).optional() }), body);
    const r = await this.prisma.report.findUnique({ where: { id: reportId }, select: { status: true, targetType: true, targetId: true } });
    if (!r) throw E.notFound('Report');
    if (r.status !== 'resolved') throw E.conflict('NOTHING_TO_APPEAL', 'Only a report with action taken can be changed after an appeal');
    const warnIds = (await this.prisma.userWarning.findMany({ where: { reportId }, select: { id: true } })).map((w) => w.id);
    const accepted = await this.prisma.appeal.findFirst({ where: { state: 'upheld', kind: { in: ['report', 'warning', 'message'] }, targetId: { in: [reportId, ...warnIds, ...(r.targetType === 'message' ? [r.targetId] : [])] } } });
    if (!accepted) throw E.conflict('NOTHING_TO_APPEAL', 'This report has no accepted appeal');
    await this.prisma.report.update({
      where: { id: reportId },
      data: mode === 'void' ? { status: 'dismissed', resolution: note || 'Voided after an accepted review', assignedTo: actor.id, resolvedAt: new Date() } : { status: 'open', resolution: null, resolvedAt: null, assignedTo: null, reopenedAt: new Date(), escalatedAt: null },
    });
    await this.prisma.userWarning.updateMany({ where: { reportId, withdrawnAt: null }, data: { withdrawnAt: new Date() } });
    if (r.targetType === 'message') await this.prisma.message.updateMany({ where: { id: r.targetId, moderationState: 'removed' }, data: { moderationState: 'ok', removedBy: null, removedReason: null, removedAt: null } });
    await this.audit.log(actor.id, mode === 'void' ? 'report.voided' : 'report.reopened', 'report', reportId, { appealId: accepted.id, ...(note ? { note } : {}) });
    return { ok: true, status: mode === 'void' ? 'dismissed' : 'open' };
  }

  /** Puts a removed listing back, unless it is already over. */
  private async restoreListing(type: string | null, id: string) {
    if (type === 'trip') {
      const t = await this.prisma.trip.findUnique({ where: { id } });
      if (t && t.status === 'cancelled' && t.dateEnd > new Date()) await this.prisma.trip.update({ where: { id }, data: { status: 'published' } });
    } else {
      const a = await this.prisma.activity.findUnique({ where: { id } });
      if (a && a.status === 'cancelled' && a.endsAt > new Date()) await this.prisma.activity.update({ where: { id }, data: { status: 'published' } });
    }
  }
}

@Controller('v1')
export class AppealsController {
  constructor(private readonly appeals: AppealsService) {}

  @Post('me/appeals')
  create(@CurrentUser() me: User, @Body() body: unknown) {
    return this.appeals.create(me, body);
  }

  @Get('me/appeals')
  mine(@CurrentUser() me: User, @Query('limit') limit?: string, @Query('cursor') cursor?: string) {
    return this.appeals.mine(me, limit, cursor);
  }

  @Post('me/appeals/:id/reply')
  reply(@CurrentUser() me: User, @Param('id') id: string, @Body() body: unknown) {
    return this.appeals.userReply(me, id, body);
  }

  @Public()
  @Post('appeals/suspension')
  suspension(@Body() body: unknown, @Ip() ip: string) {
    return this.appeals.createSuspension(body, ip);
  }

  @Staff(...STAFF)
  @Perm('reports')
  @Get('admin/appeals')
  queue(@CurrentUser() actor: User, @Query('state') state = 'open', @Query('limit') limit?: string, @Query('cursor') cursor?: string, @Query('page') page?: string, @Query('q') q?: string, @Query('reportId') reportId?: string) {
    return this.appeals.queue(actor, ['open', 'upheld', 'rejected'].includes(state) ? state : 'open', limit, cursor, page, q, reportId);
  }

  @Staff(...STAFF)
  @Perm('reports')
  @Post('admin/appeals/:id/reply')
  staffReply(@CurrentUser() actor: User, @Param('id') id: string, @Body() body: unknown) {
    return this.appeals.staffReply(actor, id, body);
  }

  @Staff(...STAFF)
  @Perm('reports')
  @Post('admin/appeals/:id/decision')
  decide(@CurrentUser() actor: User, @Param('id') id: string, @Body() body: unknown) {
    return this.appeals.decide(actor, id, body);
  }

  @Staff(...STAFF)
  @Perm('reports')
  @Post('admin/reports/:id/change-after-appeal')
  changeAfterAppeal(@CurrentUser() actor: User, @Param('id') id: string, @Body() body: unknown) {
    return this.appeals.changeAfterAppeal(actor, id, body);
  }
}
