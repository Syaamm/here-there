import { useEffect, useMemo, useRef, useState } from 'react';
import { can, get, mayDo, post, type Session } from '../api';
import { DayCard, dayKey, DayLog } from '../DayLog';
import { DateField, Select } from '../controls';
import { askText, Chip, urlParam, Empty, ErrorBanner, Loading, Page, PageBar, FilterBar, RowMenu, Search, Segmented, useAction, useLoad, Icon } from '../ui';

type A = { createdAt: string; id: string; title: string; status: string; category: string; city: string; venueName: string; startsAt: string; endsAt: string; capacity: number; joinPolicy: string; going: number; waiting: number; host: { id: string; displayName?: string } };
type T = { createdAt: string; id: string; title: string; status: string; destination: string; originCity: string; travelStyle: string; dateStart: string; dateEnd: string; budgetMin: number; budgetMax: number; budgetCurrency: string; maxCapacity: number; approvalMode: string; members: number; waiting: number; host: { id: string; displayName?: string } };

// the status filter: Confirmed (enough people going) and Full are their own choices, so Published means open with room and not yet confirmed; trips also have Planning
const STATUSES: [string, string][] = [['published', 'Published'], ['confirmed', 'Confirmed'], ['full', 'Full'], ['cancelled', 'Cancelled'], ['completed', 'Completed']];
const TRIP_STATUSES: [string, string][] = [['published', 'Published'], ['planning', 'Planning'], ['confirmed', 'Confirmed'], ['full', 'Full'], ['cancelled', 'Cancelled'], ['completed', 'Completed']];
const words = (v?: string | null) => (v ?? '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const money = (cur: string | undefined, n: number | undefined) => `${cur === 'EUR' ? '€' : (cur ?? '') + ' '}${(n ?? 0).toLocaleString('en-GB')}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();

/** Activities and trips by the day they happen: each day shows a few, "Show all" opens the rest. */
export function ContentPage({ me }: { me: Session }) {
  // opened from a report ("Open activity"): that kind, searched by its title, on the day it happens. It is read from the address when the page opens (moving to another page drops it).
  const [tab, setTab] = useState<'activities' | 'trips'>(() => (urlParam('kind') === 'trips' ? 'trips' : 'activities'));
  const [status, setStatus] = useState('');
  const [q, setQ] = useState(() => urlParam('q') ?? '');
  // the search goes to the server (it covers every page, not only the one on screen), a moment after typing stops
  const [qNow, setQNow] = useState(() => (urlParam('q') ?? '').trim());
  useEffect(() => {
    const t = setTimeout(() => setQNow(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  // which calendar month: 0 = this month, -1 = last month, 1 = next month...
  const [month, setMonth] = useState(0);
  const now = new Date();
  // one chosen day (from the calendar) replaces the month; the month arrows put the month back
  const [day, setDay] = useState(() => (/^d{4}-d{2}-d{2}$/.test(urlParam('day') ?? '') ? urlParam('day')! : ''));
  const dayStart = day ? new Date(`${day}T00:00:00`) : null;
  // the month in the viewer's own days: the rows are grouped under local days, so a trip on 1 December must not land in November's window
  const from = dayStart ?? new Date(now.getFullYear(), now.getMonth() + month, 1);
  const to = dayStart ? new Date(+dayStart + 86400000) : new Date(now.getFullYear(), now.getMonth() + month + 1, 1);
  // how many months the chosen day is from this month: the arrows step from there (from 1 December, "previous" gives November)
  const shownMonth = dayStart ? (dayStart.getFullYear() - now.getFullYear()) * 12 + dayStart.getMonth() - now.getMonth() : month;
  const monthName = dayStart ? dayStart.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : from.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  // activities sit on the day they take place, trips on the day they start (their travel date), not on the day they were added
  const [pageNo, setPageNo] = useState(1);
  useEffect(() => setPageNo(1), [tab, status, month, day, qNow]);
  // This month opens on the page that holds today (or the next day with something on), whatever page that is: count what comes
  // before today, and the page is that count divided by the page size. `land` says which page the opening scroll belongs to.
  const landKey = `${tab}|${status}|${month}|${day}|${qNow}`;
  const [land, setLand] = useState<{ key: string; page: number } | null>(null);
  useEffect(() => {
    if (day || month !== 0) {
      setLand({ key: landKey, page: 1 });
      return;
    }
    let live = true;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();
    const q1 = (to: string) => new URLSearchParams({ limit: '1', page: '1', ...(status && { status }), ...(qNow && { q: qNow }), from: monthStart, to }).toString();
    Promise.all([get<{ total?: number }>(`/v1/admin/${tab}?${q1(startOfToday.toISOString())}`), get<{ total?: number }>(`/v1/admin/${tab}?${q1(monthEnd)}`)])
      .then(([before, all]) => {
        if (!live) return;
        const lastPage = Math.max(1, Math.ceil((all.total ?? 0) / 50));
        const page = Math.min(lastPage, Math.floor((before.total ?? 0) / 50) + 1);
        setPageNo(page);
        setLand({ key: landKey, page });
      })
      .catch(() => live && setLand({ key: landKey, page: 1 }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landKey]);
  const qs = new URLSearchParams({ limit: '50', page: String(pageNo), ...(status && { status }), ...(qNow && { q: qNow }), from: from.toISOString(), to: to.toISOString() }).toString();
  const base = `/v1/admin/${tab}?${qs}`;
  const list = useLoad(() => get<{ items: (A | T)[]; page?: number; pages?: number; total?: number }>(base), [tab, status, month, pageNo, day, qNow]);
  const act = useAction(() => list.reload());
  const mod = can.moderate(me.role) && mayDo(me, 'remove_content');
  const isAct = tab === 'activities';

  const remove = async (id: string, title: string) => {
    const reason = await askText(`Remove "${title}"?`, { confirm: 'Remove' });
    if (reason) act.run(() => post(`/v1/admin/${tab}/${id}/remove`, { reason }));
  };

  const at = (x: A | T) => (isAct ? (x as A).startsAt : (x as T).dateStart);
  const items = list.data?.items ?? [];
  const days = useMemo(() => {
    const sorted = [...items].sort((a, b) => +new Date(at(a)) - +new Date(at(b)));
    const out: { key: string; at: string; items: (A | T)[] }[] = [];
    for (const x of sorted) {
      const k = dayKey(at(x));
      const last = out[out.length - 1];
      if (last && last.key === k) last.items.push(x);
      else out.push({ key: k, at: at(x), items: [x] });
    }
    return out;
  }, [items, isAct]);

  // this month opens at today (or the next day with something on): earlier days are a scroll up
  const scrolled = useRef('');
  const glideRef = useRef(0);
  useEffect(() => () => cancelAnimationFrame(glideRef.current), []);
  // the opening list stays hidden until it is on its right page AND scrolled to today, so the reader never sees it start at the top and run down
  const [placed, setPlaced] = useState('');
  const openKey = `${tab}|${status}|${month}`;
  useEffect(() => {
    if (day || month !== 0) {
      scrolled.current = '';
      setPlaced('');
    }
  }, [day, month]);
  useEffect(() => {
    const key = `${tab}|${status}|${month}`;
    // this month opens at today (activities and trips alike); only once this tab's own list has arrived, and only once per tab / filter / month
    if (day || month !== 0 || list.loading || days.length === 0 || scrolled.current === key) return;
    // only on the page that holds today, once it is known; paging through other pages never jumps
    if (!land || land.key !== landKey || land.page !== pageNo || list.data?.page !== pageNo) return;
    const today = dayKey(new Date().toISOString());
    // today, else the next day with something on, else (everything is earlier this month) the latest day
    const target = days.find((d) => d.key >= today) ?? days[days.length - 1];
    let tries = 0;
    let frame = 0;
    // the glide runs on its own (glideRef) so later re-renders do not cut it short
    const place = () => {
      const el = document.querySelector<HTMLElement>(`.au-card[data-day="${target.key}"]`);
      if (!el) {
        // the cards are not on screen yet: look again on the next frame (a few times)
        if (++tries < 20) frame = requestAnimationFrame(place);
        else setPlaced(key); // could not find it: show the list as it is rather than keep it hidden
        return;
      }
      scrolled.current = key;
      // scroll whatever holds the list (the list card, or the page itself on a small screen) so today's card is first, just under the day header
      el.style.scrollMarginTop = '62px';
      setPlaced(key);
      // the list opens at the top of its page, then glides down to today: a slow, eased scroll (the browser's own smooth scroll is too quick to read)
      const box = el.closest<HTMLElement>('.au-scroll');
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!box || box.scrollHeight <= box.clientHeight || reduce) {
        el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' as ScrollBehavior });
        return;
      }
      const delta = el.getBoundingClientRect().top - box.getBoundingClientRect().top - 62;
      const start = box.scrollTop;
      const ms = Math.min(1400, Math.max(600, Math.abs(delta) * 0.9));
      const t0 = performance.now() + 250; // a short pause first, so the list is seen at its top
      const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
      const step = (now: number) => {
        const k = Math.min(1, Math.max(0, (now - t0) / ms));
        box.scrollTop = start + delta * ease(k);
        if (k < 1) glideRef.current = requestAnimationFrame(step);
      };
      glideRef.current = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  }, [days, month, tab, status, day, list.loading, land, pageNo]);

  const settled = list.data && land?.key === landKey && land.page === pageNo && list.data.page === pageNo && !list.loading;
  // hidden only until the right page of the list has arrived (so page 1 is never seen first); it then shows at its top and glides to today
  const hold = !day && month === 0 && placed !== openKey && !settled;

  return (
    <Page
      fill
      title="Content"
    >
      <FilterBar search={<Search label="Search" placeholder="Search titles, places or hosts" value={q} onChange={setQ} />}>
        <Segmented
          label="Type"
          value={tab}
          onChange={(t) => (setTab(t), setStatus(''))}
          options={[
            { id: 'activities', label: 'Activities' },
            { id: 'trips', label: 'Trips' },
          ]}
        />
        <Select aria-label="Status" value={status} onChange={setStatus}>
          <option value="">All</option>
          {(tab === 'trips' ? TRIP_STATUSES : STATUSES).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </FilterBar>
      <div className="toolbar month-bar" role="group" aria-label="Month">
        <button type="button" className="btn small" onClick={() => (setDay(''), setMonth(shownMonth - 1))} aria-label="Previous month">
          <span style={{ display: 'grid', transform: 'rotate(90deg)' }}>
            <Icon name="chevron" />
          </span>
        </button>
        <strong style={{ minWidth: 150, textAlign: 'center' }}>{monthName}</strong>
        <button type="button" className="btn small" onClick={() => (setDay(''), setMonth(shownMonth + 1))} aria-label="Next month">
          <span style={{ display: 'grid', transform: 'rotate(-90deg)' }}>
            <Icon name="chevron" />
          </span>
        </button>
        <DateField aria-label="Pick a date" placeholder="Pick a date" value={day} onChange={setDay} compact />
      </div>
      <ErrorBanner message={list.error ?? act.error} onRetry={list.reload} />
      {list.loading && !list.data && <Loading rows={5} />}
      {list.data && days.length === 0 && <Empty>Nothing in {monthName}.</Empty>}
      {days.length > 0 && (
        <DayLog hidden={hold} key={`${tab}|${status}|${month}|${day}`} label={isAct ? 'Activities' : 'Trips'} title={isAct ? 'Activities' : 'Trips'} count={`${list.data?.total ?? items.length}`} footer={<PageBar page={list.data?.page ?? 1} pages={list.data?.pages ?? 1} total={list.data?.total ?? items.length} noun={isAct ? ['activity', 'activities'] : ['trip', 'trips']} onPage={setPageNo} busy={list.loading} />}>
          {days.map((d) => (
            <DayCard
              key={d.key}
              id={d.key}
              at={d.at}
              count={d.items.length}
              unit={isAct ? ['activity', 'activities'] : ['trip', 'trips']}
              rows={d.items.map((x) => {
                const a = x as A & T;
                return (
                  <li key={x.id}>
                    <div className="ct-row">
                      <span className="ct-time">{isAct ? `${clock(a.startsAt)} – ${clock(a.endsAt)}` : `${shortDay(a.dateStart)} – ${shortDay(a.dateEnd)}`}</span>
                      <span className="ct-main">
                        <span className="ct-title">{x.title}</span>
                        <span className="ct-meta">
                          {isAct
                            ? `${words(a.category)} · ${a.venueName}, ${a.city} · hosted by ${x.host.displayName ?? 'someone'}`
                            : `${a.originCity ? `${a.originCity} → ` : ''}${a.destination} · ${words(a.travelStyle)} · ${money(a.budgetCurrency, a.budgetMin)}–${money(a.budgetCurrency, a.budgetMax)} · hosted by ${x.host.displayName ?? 'someone'}`}
                        </span>
                      </span>
                      <span className="ct-side">
                        <span>{a.waiting > 0 && x.status !== 'completed' && x.status !== 'cancelled' ? <Chip value={`${a.waiting} waiting`} tone="warn" /> : null}</span>
                        <span className="ct-going">
                          {isAct ? (
                            <>
                              <span className="bar">
                                <i style={{ width: `${Math.min(100, (a.going / Math.max(1, a.capacity)) * 100)}%` }} />
                              </span>
                              {a.going}/{a.capacity}
                            </>
                          ) : (
                            <>
                              <span className="bar">
                                <i style={{ width: `${Math.min(100, (a.members / Math.max(1, a.maxCapacity)) * 100)}%` }} />
                              </span>
                              {a.members}/{a.maxCapacity}
                            </>
                          )}
                        </span>
                        <Chip value={x.status === "completed" ? "Completed" : x.status} tone={x.status === "completed" ? "plain" : undefined} />
                        {mod && x.status !== 'cancelled' ? <RowMenu label={`Actions for ${x.title}`} items={[{ label: 'Remove', danger: true, onSelect: () => remove(x.id, x.title) }]} /> : <span style={{ width: 38 }} />}
                      </span>
                    </div>
                  </li>
                );
              })}
            />
          ))}
        </DayLog>
      )}
    </Page>
  );
}
