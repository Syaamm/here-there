/**
 * Local demo: a few upcoming activities hosted by Marco and Sofia in Chalakudy (Kerala), so the HERE feed has something to show there.
 * Safe to run again: an upcoming activity with the same host and title is left alone, nothing is duplicated.
 * Usage: npm run build && npm run demo:chalakudy
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const HOUR = 3600 * 1000;

/** The next time it is `h:m` on India's clock (UTC+5:30, no daylight saving), `dayOffset` days from today. */
function ist(dayOffset: number, h: number, m = 0) {
  const nowIst = new Date(Date.now() + 5.5 * HOUR);
  const utcMs = Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() + dayOffset, h, m) - 5.5 * HOUR;
  return new Date(utcMs);
}

async function main() {
  const hosts = await prisma.user.findMany({ where: { email: { in: ['sofia@demo.local', 'marco@demo.local'] } } });
  const sofia = hosts.find((h) => h.email === 'sofia@demo.local');
  const marco = hosts.find((h) => h.email === 'marco@demo.local');
  if (!sofia || !marco) throw new Error('The demo accounts sofia@demo.local and marco@demo.local are missing here: run the seed first.');

  const plan = [
    { host: marco, title: 'Sunrise walk by the Chalakudy river', cat: 'sports', venue: 'Chalakudy riverside (Chalakudy)', lat: 10.3079, lng: 76.3307, start: ist(1, 6, 0), hours: 1.5, capacity: 10, about: 'An easy morning walk along the river, all paces. Tea afterwards for anyone who wants it.' },
    { host: sofia, title: 'Filter coffee and chat', cat: 'coffee', venue: 'Tea and coffee shop near the bus stand (Chalakudy)', lat: 10.3037, lng: 76.3342, start: ist(1, 9, 0), hours: 1.5, capacity: 6, about: 'Slow morning filter coffee, good company, new faces welcome. English and Malayalam are fine.' },
    { host: marco, title: 'Evening football at the ground', cat: 'sports', venue: 'Town ground (Chalakudy)', lat: 10.3052, lng: 76.3321, start: ist(1, 17, 30), hours: 2, capacity: 14, about: 'Friendly five-a-side, all levels. Come in sports shoes, we sort the teams on the spot.' },
    { host: sofia, title: 'Kerala meals lunch together', cat: 'food', venue: 'Local restaurant (Chalakudy)', lat: 10.3061, lng: 76.3355, start: ist(2, 12, 30), hours: 1.5, capacity: 8, about: 'Sadya-style meals at a long table, split the bill. Vegetarian options included.' },
    { host: marco, title: 'Cycle ride through the paddy fields', cat: 'sports', venue: 'Meeting point at the river bridge (Chalakudy)', lat: 10.3086, lng: 76.3289, start: ist(3, 6, 30), hours: 2.5, capacity: 8, about: 'A relaxed 20 km ride on quiet village roads. Bring your own cycle and water.' },
    { host: sofia, title: 'Evening tea and snacks by the river', cat: 'drinks', venue: 'Riverside tea stall (Chalakudy)', lat: 10.3074, lng: 76.3315, start: ist(3, 17, 0), hours: 2, capacity: 6, about: 'Hot tea, banana fritters and sunset over the water. Easy and friendly.' },
    { host: marco, title: 'Temple and heritage walk', cat: 'culture', venue: 'Old town centre (Chalakudy)', lat: 10.3044, lng: 76.3338, start: ist(4, 16, 0), hours: 2, capacity: 10, about: 'A slow walk through the old town lanes, with stories about the place. No experience needed.' },
  ];

  let made = 0;
  for (const p of plan) {
    const exists = await prisma.activity.findFirst({ where: { hostId: p.host.id, title: p.title, status: { not: 'cancelled' }, startsAt: { gt: new Date() } } });
    if (exists) continue;
    const a = await prisma.activity.create({
      data: {
        hostId: p.host.id, title: p.title, category: p.cat, city: 'Chalakudy', cityKey: 'chalakudy', venueName: p.venue, lat: p.lat, lng: p.lng,
        timeZone: 'Asia/Kolkata', startsAt: p.start, endsAt: new Date(+p.start + p.hours * HOUR), capacity: p.capacity, status: 'published', description: p.about,
      },
    });
    await prisma.activityMembership.create({ data: { activityId: a.id, userId: p.host.id, role: 'host' } });
    await prisma.conversation.create({ data: { scopeType: 'activity', activityId: a.id } });
    made++;
    console.log(`  ${p.start.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit' })}  ${p.host === marco ? 'Marco' : 'Sofia'}  ${p.title}`);
  }
  console.log(`\n${made} activity(ies) added in Chalakudy${made < plan.length ? ` (${plan.length - made} already there)` : ''}.`);
}

main().finally(() => prisma.$disconnect());
