import { Injectable, OnModuleInit } from '@nestjs/common';
import { STAFF_ACTIONS, STAFF_PERMISSIONS } from './constants';
import { log } from './observability';
import { hashPassword } from './password';
import { PrismaService } from './prisma.service';

/** The demo logins that existed before there were only two kinds of console account. */
const OLD_DEMO_STAFF = ['support@herethere.local', 'moderator@herethere.local', 'trustlead@herethere.local'];
/** The one demo staff login (development and demo servers only). */
export const DEMO_STAFF = { email: 'staff@herethere.local', password: 'staff-demo-1', name: 'Staff' };

/**
 * Runs once at every start and does nothing when there is nothing to do:
 *  - accounts with an old staff role (support, moderator, trust lead) become staff, with every permission;
 *  - the old demo staff logins are retired;
 *  - outside production, where the default admin exists, the demo staff login is made if it is missing.
 */
@Injectable()
export class RoleMigration implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      const moved = await this.prisma.user.updateMany({ where: { role: { in: ['support', 'moderator', 'trust_lead'] } }, data: { role: 'staff', staffPermissions: [...STAFF_PERMISSIONS] } });
      const retired = await this.prisma.user.updateMany({ where: { email: { in: OLD_DEMO_STAFF }, state: { not: 'deleted' } }, data: { state: 'deleted' } });
      if (moved.count || retired.count) log('info', 'staff roles updated', { movedToStaff: moved.count, oldDemoRetired: retired.count });
      // items left waiting by an account that was deleted: nobody can decide them, so they leave Waiting and Appeals
      const staleChecks = await this.prisma.verificationCheck.deleteMany({ where: { eligibility: 'pending', user: { state: 'deleted' } } });
      const staleAppeals = await this.prisma.appeal.deleteMany({ where: { state: 'open', user: { state: 'deleted' } } });
      if (staleChecks.count || staleAppeals.count) log('info', 'stale items of deleted accounts cleared', { verifications: staleChecks.count, appeals: staleAppeals.count });
      await this.grantActions();
      if (process.env.NODE_ENV !== 'production') await this.demoStaff();
    } catch (e) {
      log('warn', 'staff role update failed', { error: (e as Error).message });
    }
  }

  /**
   * Once: the single actions became switches of their own. Staff made before that keep what they could do (every action except asking for a new
   * identity check, which was for admins only). After this, an admin's switches are never touched again.
   */
  private async grantActions() {
    const MARK = 'system.staff_actions_granted';
    if (await this.prisma.auditEvent.findFirst({ where: { action: MARK }, select: { id: true } })) return;
    // (the place and time limits are admin-only settings: never handed out by this old, one-time grant)
    const grant = STAFF_ACTIONS.filter((a) => a !== 'require_reverification' && a !== 'set_place_limit' && a !== 'set_time_limit');
    const staff = await this.prisma.user.findMany({ where: { role: 'staff', state: { not: 'deleted' } }, select: { id: true, staffPermissions: true } });
    for (const s of staff) await this.prisma.user.update({ where: { id: s.id }, data: { staffPermissions: [...new Set([...s.staffPermissions, ...grant])] } });
    await this.prisma.auditEvent.create({ data: { action: MARK, objectType: 'system', objectId: 'staff', metadata: JSON.stringify({ staff: staff.length }) } });
    log('info', 'staff actions granted', { staff: staff.length });
  }

  private async demoStaff() {
    // only on a database made by the demo seed (the default admin is there), never in tests or on a real system
    if (!(await this.prisma.user.findUnique({ where: { email: 'admin@herethere.local' } }))) return;
    if (await this.prisma.user.findUnique({ where: { email: DEMO_STAFF.email } })) return;
    await this.prisma.user.create({
      data: {
        email: DEMO_STAFF.email,
        passwordHash: await hashPassword(DEMO_STAFF.password),
        role: 'staff',
        staffPermissions: [...STAFF_PERMISSIONS],
        adultConfirmed: true,
        emailVerifiedAt: new Date(),
        profile: { create: { displayName: DEMO_STAFF.name, homeCity: 'Milan', homeCityKey: 'milan' } },
      },
    });
    log('info', 'demo staff login created', { email: DEMO_STAFF.email });
  }
}
