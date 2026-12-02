import { Body, Controller, Get, Injectable, OnModuleDestroy, OnModuleInit, Param, Post, Query } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { z } from 'zod';
import { AuditService } from '../common/audit.service';
import { beforeKeyset, decodeKeyset, pageLimit, sliceKeyset } from '../common/paging';
import { CurrentUser, Perm, Public, Staff } from '../common/auth';
import { REVIEW_WINDOW_DAYS, URGENT_CATEGORIES } from '../common/constants';
import { E } from '../common/errors';
import { JobsService } from '../common/jobs.service';
import { PrismaService } from '../common/prisma.service';
import { parse } from '../common/validate';
import { NotificationsService } from '../notifications/notifications.service';
import { ReliabilityService } from '../reliability/reliability.controller';
import { EmailService } from '../common/email.service';
import { log } from '../common/observability';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const MOD = ['staff', 'admin'];
const ALL = ['staff', 'admin'];
/** An urgent report nobody has taken after this long goes to every administrator, marked critical. */
export const SECOND_ESCALATION_HOURS = 2;

/**
 * The moderation promise (spec 9.4, 12.2), in one place so the app, the admin console and the policy text never disagree.
 * Moderators review reports every day between these hours (Milan time); urgent reports are looked at first and, for
 * immediate danger, tell the staff at once whatever the time. A report that has waited longer than its answer time is
 * escalated to the trust leads and administrators.
 */
export const COVERAGE = { zone: 'Europe/Rome', open: 8, close: 22 };
export const ANSWER_WITHIN_HOURS = { urgent: 1, normal: 24 };
export const EMERGENCY_NUMBER = '112';

/** Is a moderator expected to be on duty at this moment? */
export function inCoverage(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: COVERAGE.zone }).format(now));
  return hour >= COVERAGE.open && hour < COVERAGE.close;
}

export function reportPolicy(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    coverage: { text: `Moderators review reports every day from ${pad(COVERAGE.open)}:00 to ${pad(COVERAGE.close)}:00 (Milan time).`, onDutyNow: inCoverage(now) },
    answerWithin: { urgent: `${ANSWER_WITHIN_HOURS.urgent} hour`, normal: `${ANSWER_WITHIN_HOURS.normal} hours` },
    emergency: { number: EMERGENCY_NUMBER, text: `If someone is in immediate danger, call ${EMERGENCY_NUMBER} (the European emergency number) first. Reports are not an emergency service.` },
  };
}

/**
 * The order staff work the queue in. Waiting reports first: urgent ones (the more levels they have been escalated, the
 * higher), then reports past their answer time (the one that has waited longest first), then age-related concerns, then the
 * rest by how soon they are due. Reports that are finished come last, newest first. The same input always gives the same order.
 */
type QueueKey = { id: string; open: boolean; priority: string; escalationLevel: number; escalated: boolean; overdue: boolean; category: string; createdAt: Date; answerBy: Date };
const queueRank = (x: QueueKey) => (!x.open ? 4 : x.priority === 'urgent' ? 0 : x.escalated || x.overdue ? 1 : x.category === 'underage' ? 2 : 3);
/** The order of the queue: -, 0, + as `a` comes before, with or after `b`. */
export function queueCmp(a: QueueKey, b: QueueKey): number {
  const ra = queueRank(a);
  const rb = queueRank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 4) return +b.createdAt - +a.createdAt || (a.id < b.id ? -1 : 1);
  if (ra === 0 && a.escalationLevel !== b.escalationLevel) return b.escalationLevel - a.escalationLevel;
  return +a.answerBy - +b.answerBy || +a.createdAt - +b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
export function orderQueue<T extends QueueKey>(items: T[]): T[] {
  return [...items].sort(queueCmp);
}

export const warnSchema = z.object({
  reason: z.string().trim().min(5, 'Say what the warning is about').max(500),
  reportId: z.string().optional(),
  messageId: z.string().optional(),
});
export const removeMessageSchema = z.object({ reason: z.string().trim().min(3).max(500), reportId: z.string().optional() });

type Flag = { flag: boolean; reasons: string[]; warnings: number; reporters: number; suspensions: number };

/** A chat's product: an activity's chat is HERE; a trip's chat and a travel match are THERE. */
export const scopeProduct = (scopeType: string): 'here' | 'there' => (scopeType === 'activity' ? 'here' : 'there');

/** Reports, messages and warnings: what staff see and can do, and the clock that keeps reports from waiting too long. */
@Injectable()
export class ModerationService implements OnModuleInit, OnModuleDestroy {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly jobs: JobsService,
    private readonly email: EmailService,
    private readonly reliability: ReliabilityService,
  ) {}

  onModuleInit() {
    // every 5 minutes: an urgent report has one hour, so a 15-minute wait would let it slip by a quarter of its time
    this.jobs.every('moderation.escalate-overdue', 5 * 60_000, () => this.escalateOverdue());
  }

  onModuleDestroy() {}

  // ---------------------------------------------------------------- when a report comes in
  isUrgent(category: string) {
    return URGENT_CATEGORIES.includes(category);
  }

  /**
   * An immediate-danger report alerts all staff at once (and emails the trust leads and administrators), at any hour. A
   * physical-safety report does the same only outside coverage hours, when nobody is looking at the queue.
   */
  async onReport(report: { id: string; category: string }) {
    const danger = report.category === 'immediate_danger';
    if (!danger && !(report.category === 'physical_safety' && !inCoverage())) return;
    const label = danger ? 'someone may be in danger' : 'a physical safety concern';
    const staff = await this.watchers(report.id);
    await this.notifications.notifyMany(staff, 'report_urgent', `Urgent report: ${label}`, 'Open the reports queue now. This one is marked urgent.', { reportId: report.id });
    const emailed = await this.emailStaff(staff, 'LAMIS: urgent report', `An urgent report is waiting (${label}). Please open the admin console, Reports, and take it.`);
    await this.audit.log(null, 'report.urgent_alerted', 'report', report.id, { staff: staff.length, emailed });
  }

  /** Who is told about a report: every admin, and the staff who may work on reports. */
  async watchers(_reportId: string) {
    const people = await this.prisma.user.findMany({ where: { role: { in: ['admin', 'staff'] }, state: 'active' }, select: { id: true, role: true, staffPermissions: true } });
    return people.filter((p) => p.role === 'admin' || p.staffPermissions.includes('reports')).map((p) => p.id);
  }

  /** One short email to each of these people. It never carries what the report says; a failure never stops the report. */
  private async emailStaff(ids: string[], subject: string, text: string) {
    const people = await this.prisma.user.findMany({ where: { id: { in: ids }, state: 'active' }, select: { id: true, email: true } });
    let sent = 0;
    for (const p of people) {
      try {
        await this.email.send(p.email, subject, text);
        sent++;
      } catch (e) {
        log('warn', 'staff alert email failed', { userId: p.id, error: (e as Error).message });
      }
    }
    return sent;
  }

  /** What the person who reported sees: where each report stands in plain words, and what staff decided (the decision text, never who else is involved). A reporter cannot appeal: the report goes to the moderators and that is all. */
  private mineRow(r: { id: string; category: string; targetType: string; status: string; createdAt: Date; resolution: string | null; resolvedAt: Date | null }) {
    const words: Record<string, string> = { open: 'Waiting for a moderator', in_review: 'Being reviewed', resolved: 'We took action', dismissed: 'We found nothing to act on' };
    const decided = r.status === 'resolved' || r.status === 'dismissed';
    return { id: r.id, category: r.category, targetType: r.targetType, status: r.status, outcome: words[r.status] ?? r.status, createdAt: r.createdAt, decidedAt: decided ? r.resolvedAt : null, decision: decided ? r.resolution : null };
  }

  async mine(me: User, limitRaw?: string, cursorRaw?: string) {
    const limit = pageLimit(limitRaw, 20);
    const found = await this.prisma.report.findMany({ where: { reporterId: me.id, ...beforeKeyset(decodeKeyset(cursorRaw)) }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: limit + 1 });
    const page = sliceKeyset(found, limit, (r) => r.createdAt);
    return { nextCursor: page.nextCursor, items: page.items.map((r) => this.mineRow(r)) };
  }

  /** One report the person made, by id (an alert opens exactly this one, whatever page of their list it is on). */
  async mineOne(me: User, id: string) {
    const r = await this.prisma.report.findFirst({ where: { id, reporterId: me.id } });
    if (!r) throw E.notFound('Report');
    return this.mineRow(r);
  }

  /** True when a report is about this person: they are the user reported, the sender of the message, or the host of the listing. */
  async isAbout(report: { id: string; targetType: string; targetId: string }, userId: string) {
    return (await this.targetUsers([report])).get(report.id) === userId;
  }

  /**
   * Reports about the person where a moderator or administrator has taken a decision (resolved). They see what it was about
   * and what was decided, never who reported or what the reporter wrote, and can ask for a review once.
   */
  async aboutMe(me: User, limitRaw?: string, cursorRaw?: string) {
    const limit = pageLimit(limitRaw, 20);
    const [acts, trips, sent] = await Promise.all([
      this.prisma.activity.findMany({ where: { hostId: me.id }, select: { id: true } }),
      this.prisma.trip.findMany({ where: { hostId: me.id }, select: { id: true } }),
      this.prisma.message.findMany({ where: { senderId: me.id }, select: { id: true }, orderBy: { createdAt: 'desc' }, take: 5000 }),
    ]);
    const found = await this.prisma.report.findMany({
      where: {
        status: 'resolved',
        voidedAt: null,
        reporterId: { not: me.id },
        OR: [
          { targetType: 'user', targetId: me.id },
          { targetType: 'activity', targetId: { in: acts.map((x) => x.id) } },
          { targetType: 'trip', targetId: { in: trips.map((x) => x.id) } },
          { targetType: 'message', targetId: { in: sent.map((x) => x.id) } },
        ],
        ...beforeKeyset(decodeKeyset(cursorRaw)),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });
    const page = sliceKeyset(found, limit, (r) => r.createdAt);
    const byReport = await this.reviewsFor(page.items, me.id);
    const what = await this.whatWasReported(page.items);
    const taken = await this.actionsTaken(page.items, me.id);
    return {
      nextCursor: page.nextCursor,
      items: page.items.map((r) => this.aboutRow(r, byReport.get(r.id), what.get(r.id), taken.get(r.id))),
    };
  }

  /**
   * The review the person asked for on each decision, with its conversation and outcome. A decision has one review, whichever way it was
   * asked for: on the report itself, on the warning it gave, or on the message it hid. They all show on the decision they belong to.
   */
  async reviewsFor(reports: { id: string; targetType: string; targetId: string }[], userId: string) {
    const ids = reports.map((r) => r.id);
    const warns = await this.prisma.userWarning.findMany({ where: { userId, reportId: { in: ids } }, select: { id: true, reportId: true } });
    const reportOfTarget = new Map<string, string>([...ids.map((id): [string, string] => [id, id]), ...warns.map((w): [string, string] => [w.id, w.reportId!]), ...reports.filter((r) => r.targetType === 'message').map((r): [string, string] => [r.targetId, r.id])]);
    const found = await this.prisma.appeal.findMany({
      where: { userId, targetId: { in: [...reportOfTarget.keys()] }, kind: { in: ['report', 'warning', 'message'] } },
      include: { thread: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'asc' },
    });
    const photos = found.length ? await this.prisma.proofImage.findMany({ where: { appealId: { in: found.map((a) => a.id) } }, select: { appealId: true } }) : [];
    const out = new Map<string, NonNullable<ReturnType<ModerationService['reviewDto']>>>();
    for (const a of found) {
      const rid = reportOfTarget.get(a.targetId ?? '');
      if (rid && !out.has(rid)) out.set(rid, this.reviewDto(a, photos.filter((p) => p.appealId === a.id).length));
    }
    return out;
  }

  /**
   * The answers to the person's review requests about decisions on reports: whether it was accepted, what the moderator wrote, and what became of
   * the report (decided again, closed with no action so nothing counts against them, or left as it was). Newest first, a page at a time.
   */
  async reviewResults(me: User, limitRaw?: string, cursorRaw?: string) {
    const limit = pageLimit(limitRaw, 20);
    const found = await this.prisma.appeal.findMany({
      where: { userId: me.id, kind: { in: ['report', 'warning', 'message'] }, state: { in: ['upheld', 'rejected'] }, ...beforeKeyset(decodeKeyset(cursorRaw)) },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });
    const page = sliceKeyset(found, limit, (x) => x.createdAt);
    const warnIds = page.items.filter((x) => x.kind === 'warning' && x.targetId).map((x) => x.targetId!);
    const msgIds = page.items.filter((x) => x.kind === 'message' && x.targetId).map((x) => x.targetId!);
    const [warns, msgReports] = await Promise.all([
      warnIds.length ? this.prisma.userWarning.findMany({ where: { id: { in: warnIds } }, select: { id: true, reportId: true } }) : [],
      msgIds.length ? this.prisma.report.findMany({ where: { targetType: 'message', targetId: { in: msgIds } }, orderBy: { resolvedAt: 'desc' }, select: { id: true, targetId: true } }) : [],
    ]);
    const reportOf = (x: { kind: string; targetId: string | null }) => (x.kind === 'report' ? x.targetId : x.kind === 'warning' ? (warns.find((w) => w.id === x.targetId)?.reportId ?? null) : (msgReports.find((r) => r.targetId === x.targetId)?.id ?? null));
    const reports = await this.prisma.report.findMany({ where: { id: { in: page.items.map(reportOf).filter((x): x is string => !!x) } } });
    const what = await this.whatWasReported(reports);
    return {
      nextCursor: page.nextCursor,
      items: page.items.map((x) => {
        const r = reports.find((y) => y.id === reportOf(x));
        // what became of the report: only an accepted review changes it
        const now = x.state !== 'upheld' || !r ? 'stands' : r.status === 'dismissed' || r.voidedAt ? 'voided' : r.status === 'resolved' ? 'decided_again' : 'being_reviewed';
        return { id: x.id, state: x.state as 'upheld' | 'rejected', note: x.decision, decidedAt: x.decidedAt, reportId: r?.id ?? null, category: r?.category ?? null, about: r ? (what.get(r.id) ?? null) : null, outcome: now as 'stands' | 'voided' | 'decided_again' | 'being_reviewed' };
      }),
    };
  }

  private reviewDto(a: { id: string; state: string; decision: string | null; message: string; createdAt: Date; decidedAt: Date | null; thread: { id: string; fromStaff: boolean; body: string; createdAt: Date }[] }, photos: number) {
    return { id: a.id, state: a.state, decision: a.decision, message: a.message, createdAt: a.createdAt, decidedAt: a.decidedAt, photos, thread: a.thread.map((m) => ({ id: m.id, fromStaff: m.fromStaff, body: m.body, createdAt: m.createdAt })) };
  }

  private aboutRow(r: { id: string; category: string; targetType: string; resolvedAt: Date | null; resolution: string | null }, a?: ReturnType<ModerationService['reviewDto']>, what?: { kind: 'message' | 'activity' | 'trip' | 'profile'; text: string | null; inside?: { kind: 'activity' | 'trip' | 'chat'; title: string | null } | null } | null, taken?: { warning: string | null; messageRemoved: string | null }) {
    // 7 days to ask for a review; with none asked by then, the decision is confirmed as it was
    const expired = !!r.resolvedAt && Date.now() - +r.resolvedAt > REVIEW_WINDOW_DAYS * 86_400_000;
    return { id: r.id, category: r.category, targetType: r.targetType, about: what ?? null, taken: taken ?? { warning: null, messageRemoved: null }, decidedAt: r.resolvedAt, decision: r.resolution, appeal: a ?? null, canAppeal: !a && !expired, confirmed: !a && expired, askBy: r.resolvedAt ? new Date(+r.resolvedAt + REVIEW_WINDOW_DAYS * 86_400_000) : null };
  }

  /** What staff did alongside a decision, in their own words: the warning that was sent, the reason a message was hidden. Shown with the decision, since these have no alert of their own. */
  async actionsTaken(reports: { id: string; targetType: string; targetId: string }[], userId: string) {
    const [warns, msgs] = await Promise.all([
      this.prisma.userWarning.findMany({ where: { reportId: { in: reports.map((r) => r.id) }, userId, withdrawnAt: null }, orderBy: { createdAt: 'asc' }, select: { reportId: true, reason: true } }),
      this.prisma.message.findMany({ where: { id: { in: reports.filter((r) => r.targetType === 'message').map((r) => r.targetId) }, moderationState: 'removed' }, select: { id: true, removedReason: true } }),
    ]);
    const removed = new Map(msgs.map((m) => [m.id, m.removedReason]));
    return new Map(reports.map((r) => [r.id, { warning: warns.filter((w) => w.reportId === r.id).map((w) => w.reason).join('\n') || null, messageRemoved: r.targetType === 'message' ? (removed.get(r.targetId) ?? null) : null }] as const));
  }

  /**
   * What the reported person is told the report was about: the message (its first words), the activity or trip (its title), or
   * their profile. This is the thing that was reported, never who reported it and never what the reporter wrote.
   */
  async whatWasReported(reports: { id: string; targetType: string; targetId: string }[]) {
    const ids = (type: string) => reports.filter((r) => r.targetType === type).map((r) => r.targetId);
    const [msgs, acts, trips] = await Promise.all([
      this.prisma.message.findMany({ where: { id: { in: ids('message') } }, select: { id: true, body: true, conversation: { select: { scopeType: true, activity: { select: { title: true } }, trip: { select: { title: true } } } } } }),
      this.prisma.activity.findMany({ where: { id: { in: ids('activity') } }, select: { id: true, title: true } }),
      this.prisma.trip.findMany({ where: { id: { in: ids('trip') } }, select: { id: true, title: true } }),
    ]);
    const text = new Map<string, string>([...msgs.map((m): [string, string] => [m.id, m.body.length > 200 ? m.body.slice(0, 200) + '…' : m.body]), ...acts.map((a): [string, string] => [a.id, a.title]), ...trips.map((t): [string, string] => [t.id, t.title])]);
    // a message: in which chat it was sent (the activity's or the trip's chat, or a private chat between two travellers)
    const inside = new Map<string, { kind: 'activity' | 'trip' | 'chat'; title: string | null }>(
      msgs.map((m) => [m.id, m.conversation.scopeType === 'activity' ? { kind: 'activity' as const, title: m.conversation.activity?.title ?? null } : m.conversation.scopeType === 'trip' ? { kind: 'trip' as const, title: m.conversation.trip?.title ?? null } : { kind: 'chat' as const, title: null }]),
    );
    const out = new Map<string, { kind: 'message' | 'activity' | 'trip' | 'profile'; text: string | null; inside?: { kind: 'activity' | 'trip' | 'chat'; title: string | null } | null }>();
    for (const r of reports) {
      if (r.targetType === 'user') out.set(r.id, { kind: 'profile', text: null });
      else if (r.targetType === 'message') out.set(r.id, { kind: 'message', text: text.get(r.targetId) ?? null, inside: inside.get(r.targetId) ?? null });
      else if (r.targetType === 'activity' || r.targetType === 'trip') out.set(r.id, { kind: r.targetType, text: text.get(r.targetId) ?? null });
    }
    return out;
  }

  /** One decision about the person, by id (an alert opens exactly this one, whatever page of their list it is on). */
  async aboutMeOne(me: User, id: string) {
    const r = await this.prisma.report.findUnique({ where: { id } });
    if (!r || r.status !== 'resolved' || r.voidedAt || r.reporterId === me.id || !(await this.isAbout(r, me.id))) throw E.notFound('Report');
    const a = (await this.reviewsFor([r], me.id)).get(r.id);
    return this.aboutRow(r, a,(await this.whatWasReported([r])).get(r.id), (await this.actionsTaken([r], me.id)).get(r.id));
  }

  /**
   * Which product a report belongs to, so every alert about it goes to that app only: an activity is HERE, a trip is THERE,
   * a chat message follows its chat (an activity's chat is HERE; a trip's or a travel match's is THERE), and a person is
   * reported from wherever the reporter was (`hint`, sent by the app). null = not known: the alert shows in both.
   */
  async productOfTarget(targetType: string, targetId: string, hint?: 'here' | 'there' | null): Promise<'here' | 'there' | null> {
    if (targetType === 'activity') return 'here';
    if (targetType === 'trip') return 'there';
    if (targetType === 'message') {
      const m = await this.prisma.message.findUnique({ where: { id: targetId }, select: { conversation: { select: { scopeType: true } } } });
      return m ? scopeProduct(m.conversation.scopeType) : (hint ?? null);
    }
    return hint ?? null;
  }

  /** Tells the person a report about them was decided, so they can read the outcome and ask for a review. */
  async tellSubject(report: { id: string; category: string; targetType: string; targetId: string; reporterId: string; product?: string | null }) {
    const who = (await this.targetUsers([report])).get(report.id);
    if (!who || who === report.reporterId) return;
    // in the app (HERE or THERE) the report came from, like every other alert about it
    await this.notifications.notify(who, 'report_decision', 'Action taken on a report about you', 'Tap to see the decision. You can ask for a review.', { reportId: report.id, ...(report.product && { product: report.product }) });
  }

  /**
   * Tells the person who filed the report that it was decided, and they can read the decision. No link to a review: A review
   * of the decision (an appeal) belongs to the person the report is about, and every alert about it goes to them alone.
   */
  async tellReporter(report: { id: string; reporterId: string; product?: string | null }, status: 'resolved' | 'dismissed') {
    const [title, body] = status === 'resolved' ? ['Action was taken on your report', 'Thank you for telling us. A moderator looked at it and took action. Tap to read the decision.'] : ['Your report was looked at', 'A moderator looked at it and no action was needed. Tap to read the decision.'];
    await this.notifications.notify(report.reporterId, 'report_update', title, body, { reportId: report.id, ...(report.product && { product: report.product }) });
  }

  // ---------------------------------------------------------------- the queue
  /** Who a report is about, as a person: the user, the sender of a message, or the host of a listing. */
  private async targetUsers(reports: { id: string; targetType: string; targetId: string }[]) {
    const out = new Map<string, string | null>();
    const messages = reports.filter((r) => r.targetType === 'message').map((r) => r.targetId);
    const acts = reports.filter((r) => r.targetType === 'activity').map((r) => r.targetId);
    const trips = reports.filter((r) => r.targetType === 'trip').map((r) => r.targetId);
    const [m, a, t] = await Promise.all([
      messages.length ? this.prisma.message.findMany({ where: { id: { in: messages } }, select: { id: true, senderId: true } }) : [],
      acts.length ? this.prisma.activity.findMany({ where: { id: { in: acts } }, select: { id: true, hostId: true } }) : [],
      trips.length ? this.prisma.trip.findMany({ where: { id: { in: trips } }, select: { id: true, hostId: true } }) : [],
    ]);
    const who = new Map<string, string>([...m.map((x) => [x.id, x.senderId] as [string, string]), ...a.map((x) => [x.id, x.hostId] as [string, string]), ...t.map((x) => [x.id, x.hostId] as [string, string])]);
    for (const r of reports) out.set(r.id, r.targetType === 'user' ? r.targetId : (who.get(r.targetId) ?? null));
    return out;
  }

  /** Repeat-offender flag: earlier warnings, several different reporters lately, or an earlier suspension. */
  async offenderFlags(userIds: string[], now = new Date()): Promise<Map<string, Flag>> {
    const ids = [...new Set(userIds)];
    const out = new Map<string, Flag>(ids.map((id) => [id, { flag: false, reasons: [], warnings: 0, reporters: 0, suspensions: 0 }]));
    if (ids.length === 0) return out;
    const [warnings, recent, suspensions] = await Promise.all([
      this.prisma.userWarning.groupBy({ by: ['userId'], where: { userId: { in: ids }, withdrawnAt: null, createdAt: { gte: new Date(+now - 180 * DAY) } }, _count: { _all: true } }),
      this.prisma.report.findMany({ where: { status: { not: 'dismissed' }, createdAt: { gte: new Date(+now - 90 * DAY) } }, select: { id: true, targetType: true, targetId: true, reporterId: true } }),
      this.prisma.auditEvent.groupBy({ by: ['objectId'], where: { action: 'user.suspend', objectType: 'user', objectId: { in: ids } }, _count: { _all: true } }),
    ]);
    for (const w of warnings) out.get(w.userId)!.warnings = w._count._all;
    for (const s of suspensions) out.get(s.objectId)!.suspensions = s._count._all;
    const who = await this.targetUsers(recent);
    const reporters = new Map<string, Set<string>>();
    for (const r of recent) {
      const u = who.get(r.id);
      if (u && out.has(u)) reporters.set(u, (reporters.get(u) ?? new Set()).add(r.reporterId));
    }
    for (const [id, f] of out) {
      f.reporters = reporters.get(id)?.size ?? 0;
      if (f.warnings >= 2) f.reasons.push(`${f.warnings} warnings in the last 6 months`);
      if (f.reporters >= 3) f.reasons.push(`reported by ${f.reporters} different people in 90 days`);
      if (f.suspensions >= 1) f.reasons.push(f.suspensions === 1 ? 'suspended before' : `suspended ${f.suspensions} times before`);
      f.flag = f.reasons.length > 0;
    }
    return out;
  }

  /**
   * The waiting reports (open or in review), in queue order, as light rows (no names, no messages): the oldest 500 plus
   * every urgent or escalated one however new, so a long queue can never hide the newest urgent report.
   */
  private async waitingLight(where: Prisma.ReportWhereInput, now: Date) {
    const select = { id: true, status: true, createdAt: true, category: true, priority: true, escalationLevel: true, escalatedAt: true, targetType: true, targetId: true } as const;
    const [oldest, urgent] = await Promise.all([
      this.prisma.report.findMany({ where, orderBy: [{ createdAt: 'asc' }], take: 500, select }),
      this.prisma.report.findMany({ where: { AND: [where, { OR: [{ priority: 'urgent' }, { category: { in: URGENT_CATEGORIES } }, { escalationLevel: { gt: 0 } }] }] }, orderBy: [{ createdAt: 'asc' }], take: 500, select }),
    ]);
    const merged = [...new Map([...oldest, ...urgent].map((r) => [r.id, r])).values()];
    return orderQueue(
      merged.map((r) => {
        const urgentNow = r.priority === 'urgent' || this.isUrgent(r.category);
        const limit = urgentNow ? ANSWER_WITHIN_HOURS.urgent : ANSWER_WITHIN_HOURS.normal;
        return { id: r.id, status: r.status, open: true, priority: urgentNow ? 'urgent' : 'normal', escalationLevel: r.escalationLevel, escalated: !!r.escalatedAt, overdue: (+now - +r.createdAt) / HOUR > limit, category: r.category, createdAt: r.createdAt, answerBy: new Date(+r.createdAt + limit * HOUR) };
      }),
    );
  }

  private async personFilter(needle: string, who: 'by' | 'against' | 'both'): Promise<Prisma.ReportWhereInput> {
    // a full email address (or an ID) is exactly one person: use only that account, not every longer address that contains it
    const exact = await this.prisma.user.findFirst({ where: { OR: [{ email: { equals: needle, mode: 'insensitive' } }, { id: needle }] }, select: { id: true } });
    const people = exact ? [exact] : await this.prisma.user.findMany({ where: { OR: [{ email: { contains: needle, mode: 'insensitive' } }, { profile: { displayName: { contains: needle, mode: 'insensitive' } } }, { id: needle }] }, select: { id: true }, take: 50 });
    const ids = people.map((p) => p.id);
    if (ids.length === 0) return { id: '__none__' };
    if (who === 'by') return { reporterId: { in: ids } };
    const by: Prisma.ReportWhereInput = { reporterId: { in: ids } };
    const reportedMessages = await this.prisma.report.findMany({ where: { targetType: 'message' }, select: { targetId: true }, take: 5000 });
    const [msgs, acts, trips] = await Promise.all([
      this.prisma.message.findMany({ where: { senderId: { in: ids }, id: { in: reportedMessages.map((m) => m.targetId) } }, select: { id: true } }),
      this.prisma.activity.findMany({ where: { hostId: { in: ids } }, select: { id: true }, take: 2000 }),
      this.prisma.trip.findMany({ where: { hostId: { in: ids } }, select: { id: true }, take: 2000 }),
    ]);
    return {
      OR: [
        ...(who === 'both' ? [by] : []),
        { targetType: 'user', targetId: { in: ids } },
        { targetType: 'message', targetId: { in: msgs.map((m) => m.id) } },
        { targetType: 'activity', targetId: { in: acts.map((a) => a.id) } },
        { targetType: 'trip', targetId: { in: trips.map((t) => t.id) } },
      ],
    };
  }

  /** One report with what it was about, how the reporter's earlier reports went, and every step taken on it. */
  async detail(id: string) {
    const r = await this.prisma.report.findUnique({ where: { id } });
    if (!r) throw E.notFound('Report');
    const name = async (userId: string | null | undefined) => (userId ? ((await this.prisma.profile.findUnique({ where: { userId }, select: { displayName: true } }))?.displayName ?? null) : null);
    let target: { type: string; title: string; lines: string[]; state?: string | null } | null = null;
    if (r.targetType === 'activity') {
      const a = await this.prisma.activity.findUnique({ where: { id: r.targetId }, include: { _count: { select: { memberships: { where: { state: 'approved' } } } } } });
      if (a) target = { type: 'Activity', title: a.title, state: a.status, lines: [`When: ${a.startsAt.toISOString()}`, `Where: ${[a.venueName, a.city].filter(Boolean).join(', ')}`, `Hosted by: ${(await name(a.hostId)) ?? 'unknown'}`, `Going: ${a._count.memberships} of ${a.capacity}`] };
    } else if (r.targetType === 'trip') {
      const t = await this.prisma.trip.findUnique({ where: { id: r.targetId }, include: { _count: { select: { memberships: { where: { state: 'approved' } } } } } });
      if (t) target = { type: 'Trip', title: t.title, state: t.status, lines: [`Dates: ${t.dateStart.toISOString()} to ${t.dateEnd.toISOString()}`, `Going to: ${t.destination}`, `Hosted by: ${(await name(t.hostId)) ?? 'unknown'}`, `Members: ${t._count.memberships} of ${t.maxCapacity}`] };
    } else if (r.targetType === 'message') {
      const m = await this.prisma.message.findUnique({ where: { id: r.targetId } });
      if (m) target = { type: 'Message', title: m.body, state: m.moderationState, lines: [`Sent by: ${(await name(m.senderId)) ?? 'unknown'}`, `Sent: ${m.createdAt.toISOString()}`, ...(m.removedReason ? [`Hidden because: ${m.removedReason}`] : [])] };
    }
    const [filed, actionTaken, noAction, events] = await Promise.all([
      this.prisma.report.count({ where: { reporterId: r.reporterId } }),
      this.prisma.report.count({ where: { reporterId: r.reporterId, status: 'resolved' } }),
      this.prisma.report.count({ where: { reporterId: r.reporterId, status: 'dismissed' } }),
      this.prisma.auditEvent.findMany({ where: { objectType: 'report', objectId: id }, orderBy: { createdAt: 'asc' }, take: 50 }),
    ]);
    const actors = await this.prisma.profile.findMany({ where: { userId: { in: [...new Set(events.map((e) => e.actorId).filter((x): x is string => !!x))] } }, select: { userId: true, displayName: true, user: { select: { role: true } } } });
    const who = new Map(actors.map((a) => [a.userId, a.displayName]));
    const roleOf = new Map(actors.map((a) => [a.userId, a.user.role]));
    // What was actually done, in words: the warning sent, the message hidden, a suspension or a new identity check. Each is recorded on its own
    // (the typed reason belongs to it, not to the closing of the report), so they are gathered here and told one by one.
    const subjectId = (await this.targetUsers([r])).get(r.id) ?? null;
    const subjectName = (subjectId ? await name(subjectId) : null) ?? 'the person';
    const [warns, hides, others] = await Promise.all([
      this.prisma.userWarning.findMany({ where: { reportId: id }, select: { reason: true, createdAt: true, createdById: true } }),
      r.targetType === 'message' ? this.prisma.auditEvent.findMany({ where: { action: 'message.removed', objectType: 'message', objectId: r.targetId } }) : Promise.resolve([]),
      subjectId && r.resolvedAt
        ? this.prisma.auditEvent.findMany({ where: { objectType: 'user', objectId: subjectId, action: { in: ['user.suspend', 'verification.reverification_required'] }, createdAt: { gte: new Date(+r.resolvedAt - 10 * 60_000), lte: new Date(+r.resolvedAt + 60_000) } } })
        : Promise.resolve([]),
    ]);
    const meta = (s: string | null): Record<string, unknown> => {
      try {
        return s ? (JSON.parse(s) as Record<string, unknown>) : {};
      } catch {
        return {};
      }
    };
    const done: { at: Date; actorId: string | null; text: string }[] = [
      ...warns.map((w) => ({ at: w.createdAt, actorId: w.createdById, text: `Sent a warning to ${subjectName}: “${w.reason}”` })),
      ...hides.map((h) => ({ at: h.createdAt, actorId: h.actorId, text: `Hid the message from the chat. Reason given: “${String(meta(h.metadata).reason ?? '')}”` })),
      ...others.map((o) => {
        const m = meta(o.metadata);
        return {
          at: o.createdAt,
          actorId: o.actorId,
          text: o.action === 'user.suspend' ? `Suspended ${subjectName} ${m.days ? `for ${m.days} ${Number(m.days) === 1 ? 'day' : 'days'}` : 'until restored'}. Reason given: “${String(m.reason ?? '')}”` : `Asked ${subjectName} to verify their identity again${m.note ? `: “${String(m.note)}”` : ''}`,
        };
      }),
    ];
    const doers = await this.prisma.profile.findMany({ where: { userId: { in: [...new Set(done.map((d) => d.actorId).filter((x): x is string => !!x))] } }, select: { userId: true, displayName: true, user: { select: { role: true } } } });
    const doer = new Map(doers.map((a) => [a.userId, a.displayName ?? (a.user.role === 'admin' ? 'An admin' : 'A staff member')]));
    return {
      id,
      target,
      reporter: { filed, actionTaken, noAction },
      reopened: !!r.reopenedAt && (r.status === 'open' || r.status === 'in_review'),
      closing: r.status === 'resolved' || r.status === 'dismissed' ? { status: r.status, note: r.resolution, at: r.resolvedAt, voidedAt: r.voidedAt } : null,
      actions: done.sort((a, b) => +a.at - +b.at).map((d) => ({ at: d.at, by: d.actorId ? (doer.get(d.actorId) ?? 'A staff member') : 'The system', text: d.text })),
      events: events.map((e) => ({ at: e.createdAt, action: e.action, by: e.actorId ? (who.get(e.actorId) ?? (roleOf.get(e.actorId) === 'admin' ? 'An admin' : 'A staff member')) : 'The system' })),
    };
  }

  /** How many reports wait, how many are urgent or overdue, and the ids of the open ones (the console's badge and overview read this, not the whole queue). */
  async waitingSummary(now = new Date()) {
    const light = await this.waitingLight({ status: { in: ['open', 'in_review'] }, category: { not: 'host_no_show' } }, now); // "the host did not come" reports are answered under Attendance
    const total = await this.prisma.report.count({ where: { status: { in: ['open', 'in_review'] }, category: { not: 'host_no_show' } } });
    return { total, open: light.filter((x) => x.status === 'open').length, inReview: light.filter((x) => x.status === 'in_review').length, urgent: light.filter((x) => x.priority === 'urgent').length, overdue: light.filter((x) => x.overdue).length, openIds: light.filter((x) => x.status === 'open').map((x) => x.id) };
  }

  async queue(status?: string, category?: string, now = new Date(), paging: { limit?: string; cursor?: string; q?: string; who?: string; page?: string; kind?: string; focus?: string } = {}) {
    // Waiting reports (status open, in_review, or waiting for both): in queue order, a page at a time (default 50) with a cursor for the next; only the
    // page is filled in. Finished ones: newest first, a page at a time (default 200) with a cursor for the next.
    // "disputed" is not a status of its own: it is a decided report (action taken) whose person has asked for a review that is still open.
    // "Action taken" for the host reports leaves those out, so each report shows under one tab only.
    let appealing: string[] | null = null;
    const hostList = category === 'host_no_show';
    if (status === 'disputed' || (hostList && status === 'resolved')) {
      appealing = (await this.prisma.appeal.findMany({ where: { kind: 'report', state: 'open' }, select: { targetId: true } })).map((a) => a.targetId).filter((x): x is string => !!x);
    }
    const disputed = status === 'disputed';
    if (disputed) status = 'resolved';
    const waiting = status === 'open' || status === 'in_review' || status === 'waiting';
    const size = waiting ? pageLimit(paging.limit, 50, 100) : pageLimit(paging.limit, 200, 200);
    let nextCursor: string | null = null;
    const where: Prisma.ReportWhereInput = { ...(status === 'waiting' ? { status: { in: ['open', 'in_review'] } } : status ? { status } : {}), category: category ? category : { not: 'host_no_show' }, ...(paging.kind === 'activity' || paging.kind === 'trip' ? { targetType: paging.kind } : {}), ...(appealing ? { id: disputed ? { in: appealing } : { notIn: appealing } } : {}) }; // the list of reports leaves out "the host did not come" (Attendance has them) unless asked for
    // search by person: "against" = reports about them (or their message, activity or trip), "by" = reports they filed
    const needle = paging.q?.trim().slice(0, 80);
    if (needle) where.AND = [await this.personFilter(needle, paging.who === 'by' ? 'by' : paging.who === 'against' ? 'against' : 'both')];
    // with a person search, how many reports each tab holds for that person (same filters, whatever the tab): Waiting, Action taken, No action needed
    let counts: { waiting: number; resolved: number; dismissed: number } | null = null;
    if (needle) {
      const { status: _tab, id: _appealing, ...forCounts } = where;
      const grouped = await this.prisma.report.groupBy({ by: ['status'], where: forCounts, _count: { _all: true } });
      const n = (...s: string[]) => grouped.filter((g) => s.includes(g.status)).reduce((a, g) => a + g._count._all, 0);
      counts = { waiting: n('open', 'in_review'), resolved: n('resolved'), dismissed: n('dismissed') };
    }
    // a search is read by page number ("Page 1 / 10"): every state, newest first
    let numbered: { page: number; pages: number; total: number; pageSize: number } | null = null;
    const include = { reporter: { select: { id: true, email: true, profile: { select: { displayName: true } } } } };
    const found = paging.page && !waiting
      ? await (async () => {
          const pageSize = pageLimit(paging.limit, 20, 50);
          const total = await this.prisma.report.count({ where });
          const pages = Math.max(1, Math.ceil(total / pageSize));
          // "Action taken" / "No action needed": the one acted on last comes first; any other list: newest filed first
          const done = status === 'resolved' || status === 'dismissed';
          const order: Prisma.ReportOrderByWithRelationInput[] = [...(done ? [{ resolvedAt: { sort: 'desc' as const, nulls: 'last' as const } }] : []), { createdAt: 'desc' }, { id: 'desc' }];
          // a link to one report ("Open the report"): the page that holds it, so it is on screen and selected
          let wanted = Number(paging.page);
          if (paging.focus) {
            const at = (await this.prisma.report.findMany({ where, orderBy: order, select: { id: true } })).findIndex((x) => x.id === paging.focus);
            if (at >= 0) wanted = Math.floor(at / pageSize) + 1;
          }
          const page = Math.min(pages, Math.max(1, Math.floor(wanted) || 1));
          numbered = { page, pages, total, pageSize };
          return this.prisma.report.findMany({ where, orderBy: order, skip: (page - 1) * pageSize, take: pageSize, include });
        })()
      : waiting
      ? await (async () => {
          let ordered = await this.waitingLight(where, now);
          let start = 0;
          if (paging.page) {
            // the console lists the newest report first, always; urgent ones are marked, not moved
            ordered = [...ordered].sort((a, b) => +b.createdAt - +a.createdAt || (a.id < b.id ? 1 : -1));
            const pageSize = pageLimit(paging.limit, 20, 50);
            const pages = Math.max(1, Math.ceil(ordered.length / pageSize));
            const at = paging.focus ? ordered.findIndex((x) => x.id === paging.focus) : -1;
            const page = Math.min(pages, Math.max(1, Math.floor(at >= 0 ? Math.floor(at / pageSize) + 1 : Number(paging.page)) || 1));
            numbered = { page, pages, total: ordered.length, pageSize };
            start = (page - 1) * pageSize;
            const rowsOfPage = ordered.slice(start, start + pageSize);
            const full = new Map((await this.prisma.report.findMany({ where: { id: { in: rowsOfPage.map((x) => x.id) } }, include })).map((r) => [r.id, r]));
            return rowsOfPage.map((x) => full.get(x.id)).filter((r): r is NonNullable<typeof r> => !!r);
          }
          if (paging.cursor) {
            let cur: QueueKey;
            try {
              const raw = JSON.parse(Buffer.from(paging.cursor, 'base64url').toString());
              cur = { ...raw, createdAt: new Date(raw.createdAt), answerBy: new Date(raw.answerBy) };
              if (typeof cur.id !== 'string' || isNaN(+cur.createdAt) || isNaN(+cur.answerBy)) throw new Error('bad');
            } catch {
              throw E.badRequest('INVALID_CURSOR', 'Invalid cursor');
            }
            start = ordered.findIndex((x) => queueCmp(x, cur) > 0);
            if (start < 0) start = ordered.length;
          }
          const pageRows = ordered.slice(start, start + size);
          const last = pageRows[pageRows.length - 1];
          nextCursor = start + size < ordered.length && last ? Buffer.from(JSON.stringify(last)).toString('base64url') : null;
          const full = new Map((await this.prisma.report.findMany({ where: { id: { in: pageRows.map((x) => x.id) } }, include })).map((r) => [r.id, r]));
          return pageRows.map((x) => full.get(x.id)).filter((r): r is NonNullable<typeof r> => !!r);
        })()
      : await this.prisma.report
          .findMany({ where: { AND: [where, beforeKeyset(decodeKeyset(paging.cursor))] }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: size + 1, include })
          .then((all) => {
            const page = sliceKeyset(all, size, (r) => r.createdAt);
            nextCursor = page.nextCursor;
            return page.items;
          });
    const rows = found;
    const evidence = await this.reliability.hostAbsenceEvidence(rows.filter((r) => r.category === 'host_no_show'));
    const who = await this.targetUsers(rows);
    const subjects = [...new Set([...who.values()].filter((x): x is string => !!x))];
    const [flags, people, assignees, msgs, acts, trips] = await Promise.all([
      this.offenderFlags(subjects, now),
      this.prisma.user.findMany({ where: { id: { in: subjects } }, select: { id: true, email: true, state: true, profile: { select: { displayName: true } } } }),
      this.prisma.user.findMany({ where: { id: { in: rows.map((r) => r.assignedTo).filter((x): x is string => !!x) } }, select: { id: true, profile: { select: { displayName: true } }, email: true } }),
      this.prisma.message.findMany({ where: { id: { in: rows.filter((r) => r.targetType === 'message').map((r) => r.targetId) } }, select: { id: true, body: true, moderationState: true, conversationId: true } }),
      // a report about a plan or a trip shows that plan or trip, so staff can see what was reported before they act
      this.prisma.activity.findMany({ where: { id: { in: rows.filter((r) => r.targetType === 'activity').map((r) => r.targetId) } }, select: { id: true, title: true, description: true, city: true, venueName: true, startsAt: true, status: true, capacity: true, host: { select: { id: true, profile: { select: { displayName: true } } } }, _count: { select: { memberships: true } } } }),
      this.prisma.trip.findMany({ where: { id: { in: rows.filter((r) => r.targetType === 'trip').map((r) => r.targetId) } }, select: { id: true, title: true, description: true, destination: true, dateStart: true, dateEnd: true, status: true, maxCapacity: true, host: { select: { id: true, profile: { select: { displayName: true } } } }, _count: { select: { memberships: true } } } }),
    ]);
    type PlanCard = { type: 'activity' | 'trip'; id: string; title: string; description: string | null; where: string; startsAt: Date; endsAt: Date | null; status: string; capacity: number; members: number; hostId: string; hostName: string | null };
    const planOf = new Map<string, PlanCard>([
      ...acts.map((a): [string, PlanCard] => [a.id, { type: 'activity', id: a.id, title: a.title, description: a.description, where: `${a.venueName}, ${a.city}`, startsAt: a.startsAt, endsAt: null, status: a.status, capacity: a.capacity, members: a._count.memberships, hostId: a.host.id, hostName: a.host.profile?.displayName ?? null }]),
      ...trips.map((t): [string, PlanCard] => [t.id, { type: 'trip', id: t.id, title: t.title, description: t.description, where: t.destination, startsAt: t.dateStart, endsAt: t.dateEnd, status: t.status, capacity: t.maxCapacity, members: t._count.memberships, hostId: t.host.id, hostName: t.host.profile?.displayName ?? null }]),
    ]);
    const person = new Map(people.map((p) => [p.id, p]));
    const assignee = new Map(assignees.map((a) => [a.id, a.profile?.displayName ?? a.email]));
    const message = new Map(msgs.map((m) => [m.id, m]));
    const items = rows.map((r) => {
      const open = ['open', 'in_review'].includes(r.status);
      const urgent = r.priority === 'urgent' || this.isUrgent(r.category);
      const ageHours = (+now - +r.createdAt) / HOUR;
      const subject = who.get(r.id) ?? null;
      const answerBy = new Date(+r.createdAt + (urgent ? ANSWER_WITHIN_HOURS.urgent : ANSWER_WITHIN_HOURS.normal) * HOUR);
      return {
        ...r,
        priority: urgent ? 'urgent' : 'normal',
        open,
        answerBy,
        evidence: evidence.get(r.id) ?? null,
        ageHours: Math.round(ageHours * 10) / 10,
        overdue: open && ageHours > (urgent ? ANSWER_WITHIN_HOURS.urgent : ANSWER_WITHIN_HOURS.normal),
        escalated: !!r.escalatedAt,
        assignedName: r.assignedTo ? (assignee.get(r.assignedTo) ?? 'A moderator') : null,
        subject: subject ? { userId: subject, displayName: person.get(subject)?.profile?.displayName ?? null, email: person.get(subject)?.email ?? null, state: person.get(subject)?.state ?? null } : null,
        message: r.targetType === 'message' ? (message.get(r.targetId) ?? null) : null,
        target: r.targetType === 'activity' || r.targetType === 'trip' ? (planOf.get(r.targetId) ?? null) : null,
        repeatOffender: subject ? (flags.get(subject) ?? null) : null,
      };
    });
    return { items: numbered ? items : orderQueue(items), nextCursor, ...(counts ? { counts } : {}), ...(numbered ? { ...(numbered as object), focused: paging.focus ?? null } : {}) };
  }

  /** Who is carrying what: each moderator's open reports, how long the oldest has waited, and what the queue looks like. */
  async workload(now = new Date()) {
    const mods = await this.prisma.user.findMany({ where: { role: { in: MOD }, state: 'active' }, select: { id: true, email: true, role: true, profile: { select: { displayName: true } } } });
    const open = await this.prisma.report.findMany({ where: { status: { in: ['open', 'in_review'] } }, select: { assignedTo: true, createdAt: true, status: true, category: true, priority: true } });
    const done = await this.prisma.report.groupBy({ by: ['assignedTo'], where: { status: { in: ['resolved', 'dismissed'] }, resolvedAt: { gte: new Date(+now - 7 * DAY) } }, _count: { _all: true } });
    const doneBy = new Map(done.map((d) => [d.assignedTo, d._count._all]));
    const slaOf = (r: { category: string; priority: string }) => (r.priority === 'urgent' || this.isUrgent(r.category) ? ANSWER_WITHIN_HOURS.urgent : ANSWER_WITHIN_HOURS.normal);
    const overdue = (r: (typeof open)[number]) => (+now - +r.createdAt) / HOUR > slaOf(r);
    const unassigned = open.filter((r) => !r.assignedTo);
    return {
      policy: reportPolicy(now),
      queue: { unassigned: unassigned.length, urgent: open.filter((r) => r.priority === 'urgent' || this.isUrgent(r.category)).length, overdue: open.filter(overdue).length, oldestUnassignedHours: unassigned.length ? Math.round(((+now - Math.min(...unassigned.map((r) => +r.createdAt))) / HOUR) * 10) / 10 : null },
      moderators: mods
        .map((m) => {
          const mine = open.filter((r) => r.assignedTo === m.id);
          return {
            id: m.id,
            name: m.profile?.displayName ?? m.email,
            role: m.role,
            assigned: mine.length,
            overdue: mine.filter(overdue).length,
            oldestHours: mine.length ? Math.round(((+now - Math.min(...mine.map((r) => +r.createdAt))) / HOUR) * 10) / 10 : null,
            resolvedLast7Days: doneBy.get(m.id) ?? 0,
          };
        })
        .sort((a, b) => b.assigned - a.assigned || a.name.localeCompare(b.name)),
    };
  }

  /**
   * What happens when nobody answers:
   *  - level 1, past its answer time (1 hour urgent, 24 hours otherwise): the trust leads and administrators are told, once.
   *    For an urgent report they are emailed too, and the person who reported is told we have not answered yet.
   *  - level 2, urgent and still nobody has taken it after 2 hours: every administrator is alerted and emailed, marked critical.
   * Each level happens once per report. Returns how many reports moved up a level in this round.
   */
  async escalateOverdue(now = new Date()) {
    const open = await this.prisma.report.findMany({ where: { status: { in: ['open', 'in_review'] } } });
    let moved = 0;
    for (const r of open) {
      const urgent = r.priority === 'urgent' || this.isUrgent(r.category);
      const hours = (+now - +r.createdAt) / HOUR;
      const level = r.escalationLevel || (r.escalatedAt ? 1 : 0); // reports escalated before levels existed count as level 1
      const ageMinutes = Math.round(hours * 60);
      if (level < 1 && hours > (urgent ? ANSWER_WITHIN_HOURS.urgent : ANSWER_WITHIN_HOURS.normal)) {
        await this.prisma.report.update({ where: { id: r.id }, data: { escalatedAt: now, escalationLevel: 1 } });
        const told = await this.watchers(r.id);
        if (urgent) {
          await this.notifications.notifyMany(told, 'report_escalated', 'An urgent report has not been answered', `An urgent report has waited about ${ageMinutes} minutes and nobody has taken it.`, { reportId: r.id, level: 1 });
          await this.emailStaff(told, 'LAMIS: urgent report unanswered', `An urgent report has waited about ${ageMinutes} minutes and nobody has taken it. Please open the admin console, Reports, now.`);
        } else await this.notifications.notifyMany(told, 'report_escalated', 'A report is overdue', `A ${r.category.replace(/_/g, ' ')} report has waited longer than its answer time and has not been resolved.`, { reportId: r.id });
        if (urgent) {
          // the person who reported hears that we are late, and is reminded of the emergency number
          await this.notifications.notify(r.reporterId, 'report_update', 'We have not answered your report yet', `Your urgent report is still waiting and a senior member of staff has been told. If anyone is in danger right now, call ${EMERGENCY_NUMBER}.`, { reportId: r.id, ...(r.product && { product: r.product }) });
        }
        await this.audit.log(null, 'report.escalated', 'report', r.id, { category: r.category, level: 1, urgent });
        moved++;
      }
      // nobody has taken an urgent report in two hours: the last step
      if (urgent && level < 2 && !r.firstReviewedAt && hours > SECOND_ESCALATION_HOURS) {
        await this.prisma.report.update({ where: { id: r.id }, data: { escalationLevel: 2, ...(r.escalatedAt ? {} : { escalatedAt: now }) } });
        const admins = await this.prisma.user.findMany({ where: { role: 'admin', state: 'active' }, select: { id: true } });
        await this.notifications.notifyMany(admins.map((a) => a.id), 'report_escalated', 'CRITICAL: nobody has answered an urgent report', `An urgent report has waited about ${ageMinutes} minutes and nobody has taken it.`, { reportId: r.id, level: 2 });
        await this.emailStaff(admins.map((a) => a.id), 'LAMIS: CRITICAL urgent report unanswered', `CRITICAL: an urgent report has waited about ${ageMinutes} minutes and nobody has taken it. Open the admin console, Reports, now.`);
        await this.audit.log(null, 'report.escalated', 'report', r.id, { category: r.category, level: 2, urgent });
        if (level >= 1) moved++;
      }
    }
    return moved;
  }

  // ---------------------------------------------------------------- acting on a message or a person
  /** A message with a little of what was said around it, for deciding a report about it. */
  async message(id: string) {
    const m = await this.prisma.message.findUnique({ where: { id }, include: { sender: { select: { id: true, profile: { select: { displayName: true } } } }, conversation: { select: { scopeType: true, tripId: true, activityId: true } } } });
    if (!m) throw E.notFound('Message');
    const around = await this.prisma.message.findMany({
      where: { conversationId: m.conversationId, createdAt: { gte: new Date(+m.createdAt - 30 * 60_000), lte: new Date(+m.createdAt + 30 * 60_000) } },
      orderBy: { createdAt: 'asc' },
      take: 12,
      include: { sender: { select: { id: true, profile: { select: { displayName: true } } } } },
    });
    return {
      id: m.id,
      body: m.body,
      state: m.moderationState,
      removedReason: m.removedReason,
      sentAt: m.createdAt,
      sender: { id: m.sender.id, displayName: m.sender.profile?.displayName ?? null },
      scope: m.conversation.scopeType,
      around: around.map((x) => ({ id: x.id, body: x.body, sentAt: x.createdAt, sender: x.sender.profile?.displayName ?? 'Member', state: x.moderationState, isThis: x.id === m.id })),
    };
  }

  /** Hides a message from the chat (kept for the record, so a report or an appeal can still look at it). The sender is told why. */
  async removeMessage(actor: User, id: string, body: unknown) {
    const { reason, reportId } = parse(removeMessageSchema, body);
    const m = await this.prisma.message.findUnique({ where: { id }, include: { conversation: { select: { scopeType: true } } } });
    if (!m) throw E.notFound('Message');
    if (m.moderationState === 'removed') return { ok: true, state: 'removed' };
    await this.prisma.message.update({ where: { id }, data: { moderationState: 'removed', removedBy: actor.id, removedReason: reason, removedAt: new Date() } });
    await this.audit.log(actor.id, 'message.removed', 'message', id, { reason, senderId: m.senderId });
    // in the app the chat belongs to (an activity's chat: HERE; a trip's or a travel match's: THERE)
    // removed while deciding a report: no alert of its own, the report's decision is the one alert (it carries this reason)
    if (m.senderId !== actor.id && !reportId) await this.notifications.notify(m.senderId, 'message_removed', 'A moderator removed your message', 'Tap to read why. You can ask for a review.', { messageId: id, reason, product: scopeProduct(m.conversation.scopeType) });
    return { ok: true, state: 'removed' };
  }

  async restoreMessage(actor: User, id: string) {
    const m = await this.prisma.message.findUnique({ where: { id } });
    if (!m) throw E.notFound('Message');
    if (m.moderationState !== 'removed') return { ok: true, state: m.moderationState };
    await this.prisma.message.update({ where: { id }, data: { moderationState: 'ok', removedBy: null, removedReason: null, removedAt: null } });
    await this.audit.log(actor.id, 'message.restored', 'message', id);
    return { ok: true, state: 'ok' };
  }

  /** A formal warning: the person is told what it is about, it can be appealed once, and it counts toward the repeat-offender flag. */
  async warn(actor: User, userId: string, body: unknown) {
    const dto = parse(warnSchema, body);
    const target = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!target || target.state === 'deleted') throw E.notFound('User');
    if (target.id === actor.id) throw E.badRequest('INVALID_TARGET', 'You cannot warn yourself');
    if (target.role !== 'user' && actor.role !== 'admin') throw E.forbidden('FORBIDDEN', 'Only admins can warn staff');
    // which activity or trip it is about, when the report it was given on (or the message) says so
    const about = await this.planOf(dto.reportId, dto.messageId);
    // which app the warning shows in: the one its report came from; else the plan or chat it is about; else both
    const report = dto.reportId ? await this.prisma.report.findUnique({ where: { id: dto.reportId } }) : null;
    const msgScope = !report && dto.messageId ? (await this.prisma.message.findUnique({ where: { id: dto.messageId }, select: { conversation: { select: { scopeType: true } } } }))?.conversation.scopeType : undefined;
    const product = (report?.product as 'here' | 'there' | null | undefined) ?? (about ? (about.type === 'activity' ? 'here' : 'there') : msgScope ? scopeProduct(msgScope) : null);
    const w = await this.prisma.userWarning.create({ data: { userId, reason: dto.reason, reportId: dto.reportId, messageId: dto.messageId, createdById: actor.id, aboutType: about?.type, aboutId: about?.id } });
    // Only a warning given from the person's profile has an alert of its own, and it cannot be appealed. A warning given while
    // deciding a report is shown with that decision (the one alert is the report's), where the decision can be reviewed.
    if (!dto.reportId) {
      const appealable = !!dto.messageId;
      await this.notifications.notify(userId, 'warning', 'A moderator warned you', about ? `${about.title} · Tap to read why.` : appealable ? 'Tap to read why. You can ask for a review.' : 'Tap to read why.', { warningId: w.id, reason: dto.reason, appealable, ...(about && { aboutType: about.type, aboutId: about.id, aboutTitle: about.title }), ...(product && { product }) });
    }
    await this.audit.log(actor.id, 'user.warned', 'user', userId, { warningId: w.id, reason: dto.reason, reportId: dto.reportId });
    // the warning does not decide its report: a moderator closes the report by hand, with a reason
    const flag = (await this.offenderFlags([userId])).get(userId)!;
    return { id: w.id, warningsInLastSixMonths: flag.warnings, repeatOffender: flag };
  }

  /** A person's own warnings, for their data download and for the review screen. */
  /** The activity or trip a report (or a message) is about: the reported plan itself, or the plan whose chat the message was in. */
  private async planOf(reportId?: string, messageId?: string): Promise<{ type: 'activity' | 'trip'; id: string; title: string } | null> {
    let targetType: string | null = messageId ? 'message' : null;
    let targetId: string | null = messageId ?? null;
    if (reportId) {
      const rep = await this.prisma.report.findUnique({ where: { id: reportId }, select: { targetType: true, targetId: true } });
      if (rep) [targetType, targetId] = [rep.targetType, rep.targetId];
    }
    if (!targetType || !targetId) return null;
    if (targetType === 'message') {
      const m = await this.prisma.message.findUnique({ where: { id: targetId }, select: { conversation: { select: { activity: { select: { id: true, title: true } }, trip: { select: { id: true, title: true } } } } } });
      const c = m?.conversation;
      return c?.activity ? { type: 'activity', id: c.activity.id, title: c.activity.title } : c?.trip ? { type: 'trip', id: c.trip.id, title: c.trip.title } : null;
    }
    if (targetType === 'activity') {
      const a = await this.prisma.activity.findUnique({ where: { id: targetId }, select: { id: true, title: true } });
      return a ? { type: 'activity', id: a.id, title: a.title } : null;
    }
    if (targetType === 'trip') {
      const t = await this.prisma.trip.findUnique({ where: { id: targetId }, select: { id: true, title: true } });
      return t ? { type: 'trip', id: t.id, title: t.title } : null;
    }
    return null;
  }

  async warningsFor(userId: string) {
    return this.prisma.userWarning.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async offenderFor(userId: string) {
    return (await this.offenderFlags([userId])).get(userId)!;
  }
}

@Controller('v1')
export class ModerationController {
  constructor(
    private readonly moderation: ModerationService,
  ) {}

  /** What a person is told about how reports are handled: hours, answer times and the emergency number. Public. */
  @Public()
  @Get('reports/policy')
  policy() {
    return reportPolicy();
  }

  @Get('me/reports')
  mine(@CurrentUser() me: User, @Query('limit') limit?: string, @Query('cursor') cursor?: string) {
    return this.moderation.mine(me, limit, cursor);
  }

  @Get('me/reports/:id')
  mineOne(@CurrentUser() me: User, @Param('id') id: string) {
    return this.moderation.mineOne(me, id);
  }

  @Get('me/review-results')
  reviewResults(@CurrentUser() me: User, @Query('limit') limit?: string, @Query('cursor') cursor?: string) {
    return this.moderation.reviewResults(me, limit, cursor);
  }

  @Get('me/reports-about-me/:id')
  aboutMeOne(@CurrentUser() me: User, @Param('id') id: string) {
    return this.moderation.aboutMeOne(me, id);
  }

  @Get('me/reports-about-me')
  aboutMe(@CurrentUser() me: User, @Query('limit') limit?: string, @Query('cursor') cursor?: string) {
    return this.moderation.aboutMe(me, limit, cursor);
  }

  @Staff('admin')
  @Get('admin/reports/workload')
  workload() {
    return this.moderation.workload();
  }

  @Staff(...ALL)
  @Perm('reports')
  @Get('admin/messages/:id')
  async message(@CurrentUser() actor: User, @Param('id') id: string) {
    return this.moderation.message(id);
  }

  @Staff(...MOD)
  @Perm('reports', 'hide_messages')
  @Post('admin/messages/:id/remove')
  async remove(@CurrentUser() actor: User, @Param('id') id: string, @Body() body: unknown) {
    return this.moderation.removeMessage(actor, id, body);
  }

  @Staff(...MOD)
  @Perm('reports', 'hide_messages')
  @Post('admin/messages/:id/restore')
  async restore(@CurrentUser() actor: User, @Param('id') id: string) {
    return this.moderation.restoreMessage(actor, id);
  }

  @Staff(...MOD)
  @Perm('reports', 'warn_users')
  @Post('admin/users/:id/warn')
  async warn(@CurrentUser() actor: User, @Param('id') id: string, @Body() body: unknown) {
    return this.moderation.warn(actor, id, body);
  }

  @Staff(...ALL)
  @Perm('users')
  @Get('admin/users/:id/offender')
  async offender(@CurrentUser() actor: User, @Param('id') id: string) {
    return this.moderation.offenderFor(id);
  }
}
