import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useIsFocused, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Keyboard, Linking, Platform, Pressable, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Text, TextInput } from '@/components/ScaledText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Menu } from '@/components/Menu';
import { ReportSheet } from '@/components/ReportSheet';
import { CatPhoto } from '@/components/CatPhoto';
import { SkeletonChat } from '@/components/Skeleton';
import { Appear, setInView } from '@/components/Pop';
import { planDays, useClashes } from '@/components/ClashNotice';
import { MonthCalendar } from '@/components/CreateParts';
import { lastPlanningDay, shortDay } from '@/components/DateRangeSheet';
import { Avatar, Banner, Btn, Empty, ErrorBanner, Field, Screen, Sheet, Txt, useGo } from '@/components/ui';
import { ApiError, get, post, type ConversationRef, type GroupInfo, type Notif, type Trip } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { confirmAsync } from '@/lib/confirm';
import { dateSpan, dayAtNoon, dayLabel, hhmm, isoDay, parseDay } from '@/lib/format';
import { keyboardGap, useKeyboardOverlap, keyboardTaps } from '@/lib/keyboard';
import { cursorDeps, errMsg, isOutage, patchCache, useAction, useLoad } from '@/lib/hooks';
import { showToast } from '@/lib/toast';
import { BackArrow } from '@/components/TabHeader';
import { statusTop } from '@/lib/layout';
import { clearOpenChat, setOpenChat, useLiveEvents } from '@/lib/live';
import { refreshUnread } from '@/lib/unread';
import { t, useT } from '@/lib/i18n';
import { useCoach, useCoachRef } from '@/lib/coach';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEnterMode, useTheme } from '@/lib/theme';
import { ScaleScope, useSmallPhoneShrink, sc, sp, sph } from '@/lib/scale';

type PollInfo = { id: string; title: string; dateStart: string | null; dateEnd: string | null; state: 'open' | 'adopted' | 'closed'; accept: number; reject: number; myVote: 'accept' | 'reject' | null };
type Msg = { id: string; body: string; kind?: 'text' | 'poll' | 'system'; poll?: PollInfo | null; createdAt: string; sender: { id: string; displayName: string; photoUrl?: string | null; /** blocked with you: shown only as "Blocked user" */ blocked?: boolean } };

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** A date poll in the chat: everyone answers accept or reject; the organizer can turn the dates into the trip's final dates. */
function PollCard({ m, amHost, busy, voting, error, datesLocked, current, onVote, onClose }: { m: Msg; /** the trip's dates right now, to compare with the proposed ones */ current?: { start: string; end: string } | null; amHost: boolean; busy: boolean; voting: boolean; error: string | null; datesLocked: string | null; onVote: (v: 'accept' | 'reject') => void; onClose: (adopt: boolean) => void }) {
  const { t } = useT();
  const { c } = useTheme();
  const p = m.poll;
  if (!p) return null;
  const open = p.state === 'open';
  // dates that have already passed (or a trip that can no longer change its dates) are not offered: said here, in the card, not as an error afterwards
  const passed = !!p.dateStart && new Date(p.dateStart) <= new Date();
  const why = passed ? t('These dates have already passed, so they cannot be used.') : datesLocked;
  const choice = (v: 'accept' | 'reject', label: string, icon: React.ComponentProps<typeof Ionicons>['name']) => {
    const on = p.myVote === v;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('{label}. {n} so far', { label, n: v === 'accept' ? p.accept : p.reject })}
        accessibilityState={{ selected: on, disabled: !open || busy || voting || !!p.myVote }}
        disabled={!open || busy || voting || !!p.myVote} // an answer is recorded once and is final
        onPress={() => onVote(v)}
        hitSlop={{ top: 3, bottom: 3 }}
        style={({ pressed }) => [{ flex: 1, height: sc(38), borderRadius: sc(999), borderWidth: 1.5, borderColor: on ? c.forest : c.line, backgroundColor: on ? c.forest : c.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: sp(6), opacity: open ? 1 : 0.6 }, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name={icon} size={sc(16)} color={on ? '#fff' : c.text} />
        <Text numberOfLines={1} style={{ flexShrink: 1, color: on ? '#fff' : c.text, fontWeight: '700', fontSize: 12, includeFontPadding: false }}>{label} · {v === 'accept' ? p.accept : p.reject}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ alignSelf: 'center', width: '92%', backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: sc(16), padding: sp(12), gap: sp(10), marginVertical: sp(6) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(8) }}>
        <Ionicons name="calendar-outline" size={sc(16)} color={c.green} />
        <Text style={{ color: c.green, fontWeight: '800', fontSize: 12, letterSpacing: 0.6 }}>{open ? t('DATE POLL · OPEN') : p.state === 'adopted' ? t('DATE POLL · DATES CHOSEN') : t('DATE POLL · CLOSED')}</Text>
      </View>
      <Text style={{ color: c.text, fontWeight: '800', fontSize: 16, lineHeight: 21 }}>{p.title}</Text>
      {p.dateStart && p.dateEnd ? (
        <View style={{ gap: sp(6) }}>
          {/* the change at a glance: the trip's dates now, and the dates being voted on */}
          {open && current ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(8) }}>
              <Text style={{ color: c.muted, fontSize: 12, width: sc(64) }}>{t('Now')}</Text>
              <Text style={{ color: c.muted, fontWeight: '500', fontSize: 12, textDecorationLine: 'line-through' }}>{dateSpan(current.start, current.end)}</Text>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(8) }}>
            <Text style={{ color: c.muted, fontSize: 12, width: sc(64) }}>{p.state === 'adopted' ? t('New dates') : t('Proposed')}</Text>
            <View style={{ backgroundColor: c.accentSoft, borderRadius: sc(999), paddingHorizontal: sph(10), paddingVertical: sp(4) }}>
              <Text style={{ color: c.forest, fontWeight: '700', fontSize: 12 }}>{dateSpan(p.dateStart, p.dateEnd)}</Text>
            </View>
          </View>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: sp(8) }}>
        {choice('accept', t('Accept'), 'checkmark')}
        {choice('reject', t('Reject'), 'close')}
      </View>
      {p.myVote ? <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>{p.myVote === 'accept' ? t('You accepted. Your answer is recorded and cannot be changed.') : t('You rejected. Your answer is recorded and cannot be changed.')}</Text> : null}
      {amHost && open ? (
        <View style={{ flexDirection: 'row', gap: sp(8) }}>
          {p.dateStart && p.dateEnd && !why ? <Btn title={t('Use these dates')} small onPress={() => onClose(true)} loading={busy} style={{ flex: 1 }} /> : null}
          <Btn title={t('Close poll')} small variant="secondary" onPress={() => onClose(false)} loading={busy} style={{ flex: 1 }} />
        </View>
      ) : null}
      {amHost && open && p.dateStart && p.dateEnd && why ? <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>{why}</Text> : null}
      {/* an answer that did not go through is said here, inside this poll, and never as a message in the chat */}
      {error ? <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 12, lineHeight: 17, fontWeight: '600' }}>{error}</Text> : null}
    </View>
  );
}

/** Opens an outside address, after a safety notice. */
async function openLink(url: string) {
  const full = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  if (await confirmAsync(t('Leave Lamis?'), t("This opens {site} in your browser. We don't check outside websites. Never send money, deposits or ID documents to anyone you met through the app, and book travel only with suppliers you trust.", { site: hostOf(full) }), t('Open link'))) void Linking.openURL(full);
}

/** A message's text, with any web address in it pressable (it shows the safety notice before it opens). */
function Linkified({ text, linkColor }: { text: string; linkColor: string }) {
  const { t } = useT();
  const parts = text.split(/((?:https?:\/\/|www\.)[^\s]+)/gi);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text key={i} accessibilityRole="link" accessibilityHint={t('Opens a safety notice first')} onPress={() => void openLink(part)} style={{ color: linkColor, textDecorationLine: 'underline', fontWeight: '700' }}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * Group chat for activities (HERE) and trips (THERE).
 * Access is decided by the server from live membership on every call, so removal or leaving cuts access at once.
 */
export default function ChatRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // one fresh screen per conversation: opening another chat never shows the previous one for a moment first
  // narrow phones draw the chat a little smaller (text, bubbles, the box and the buttons), so it is not big on a small screen
  const shrink = useSmallPhoneShrink();
  return (
    <ScaleScope factor={shrink}>
      <Chat key={id} id={id} />
    </ScaleScope>
  );
}

/**
 * One message bubble. Typing in the box redraws the whole chat screen on every key, so the bubbles are drawn again only when
 * their own message (or how it is shown) changed.
 */
const Bubble = memo(
  function Bubble({ m, mine, showName, newDay, onPick }: { m: Msg; mine: boolean; showName: boolean; newDay: boolean; onPick: (m: Msg) => void }) {
    const { t } = useT();
    const { c, mode } = useTheme();
    const go = useGo();
    const z = useSmallPhoneShrink();
    return (
      <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: z < 1 ? '90%' : '86%', marginTop: showName || newDay ? sp(8) : 0, gap: sp(6) }}>
        {/* who wrote it: face and name above the bubble, once per run of messages (tap for their profile) */}
        {showName && (
          <Pressable accessibilityRole="link" accessibilityLabel={t("View {name}'s profile", { name: m.sender.displayName })} onPress={() => (m.sender.blocked ? undefined : go(`/user/${m.sender.id}`))} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: sp(10), minHeight: sc(36) }}>
            <Avatar name={m.sender.displayName} uri={m.sender.photoUrl} size={34} />
            <Text numberOfLines={1} style={{ flexShrink: 1, color: c.text, fontWeight: '500', fontSize: 16, lineHeight: 21 }}>{m.sender.displayName}</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityLabel={`${mine ? t('You') : m.sender.displayName}: ${m.body}, ${hhmm(m.createdAt)}`}
          accessibilityHint={mine ? undefined : t('Press and hold for report and block options')}
          accessibilityActions={mine ? undefined : [{ name: 'more', label: t('Report or block') }]}
          onAccessibilityAction={() => onPick(m)}
          onLongPress={mine ? undefined : () => onPick(m)}
          delayLongPress={350}
          style={{ alignSelf: mine ? 'flex-end' : 'flex-start', marginLeft: mine || !showName ? 0 : 0, backgroundColor: mine ? c.forest : c.surface, borderWidth: mine || mode === 'there' ? 0 : 1, borderColor: c.line, borderRadius: Math.round(24 * z), paddingHorizontal: Math.round(18 * z), paddingTop: Math.round(12 * z), paddingBottom: Math.round(8 * z), ...(Platform.OS === 'android' ? null : { shadowColor: '#000', shadowOpacity: mine ? 0 : 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: sc(3) }, elevation: mine ? 0 : 1 }) }}
        >
          <Text style={{ color: mine ? '#fff' : c.text, fontSize: 16, lineHeight: 25 }}>
            <Linkified text={m.body} linkColor={mine ? '#BFE6D4' : c.green} />
          </Text>
          {/* a message with a web address carries its own caution, before anyone taps it */}
          {/(?:https?:\/\/|www\.)/i.test(m.body) ? (
            <Text style={{ color: mine ? '#B9CFC8' : c.warnFg, fontSize: 12, lineHeight: 16, marginTop: sp(4) }}>{t('Opens outside the app. We do not check it. Never send money or ID documents.')}</Text>
          ) : null}
          <Text style={{ alignSelf: 'flex-end', color: mine ? '#B9CFC8' : c.muted, fontSize: 12, lineHeight: 16, marginTop: 2 }}>{hhmm(m.createdAt)}</Text>
        </Pressable>
      </View>
    );
  },
  (a, b) => a.m.id === b.m.id && a.m.body === b.m.body && a.mine === b.mine && a.showName === b.showName && a.newDay === b.newDay,
);

/** The small gap between two messages. */
const RowGap = () => <View style={{ height: sc(6) }} />;

function Chat({ id }: { id: string }) {
  const { t, tn } = useT();
  const { me } = useMe();
  const { c, mode } = useTheme();
  const router = useRouter();
  const go = useGo();
  const insets = useSafeAreaInsets();

  // Only a chat that is the screen in front counts as read. This screen stays loaded behind others, and a reload there
  // (the app opening, a message arriving) must not clear the alert.
  const focused = useIsFocused();
  const inFront = useRef(focused);
  inFront.current = focused;
  const msgs = useLoad(() => get<{ writable: boolean; ended?: boolean; items: Msg[]; nextCursor?: string | null }>(`/v1/conversations/${id}/messages${inFront.current ? '?read=1' : ''}`), [id], 30_000, 'chat:msgs', { animate: true, live: true });
  // a new message for this chat (or a reconnect) loads at once; the 30-second poll above is only the safety net
  // while this chat is the screen in front, the server knows: a message to it then needs no alert and no push for this person
  useEffect(() => {
    if (!focused) return;
    setOpenChat(id);
    return () => clearOpenChat(id);
  }, [focused, id]);
  useLiveEvents((e) => {
    if (!inFront.current) return; // not on screen: it loads when you open it
    if (e.type === 'message' && e.conversationId === id) {
      const m = e.message;
      if ((m.kind ?? 'text') === 'text' && msgs.data) {
        // a plain message already holds everything the screen needs: put it in its place, no fetch at all
        patchCache<NonNullable<typeof msgs.data>>('chat:msgs', [id], (old) =>
          old.items.some((x) => x.id === m.id) ? old : { ...old, items: [...old.items, m as Msg].sort((a, b) => (a.createdAt < b.createdAt || (a.createdAt === b.createdAt && a.id < b.id) ? -1 : 1)) },
        );
      } else void msgs.reload(); // a poll, a notice, or nothing on screen yet
      return;
    }
    if (e.type === 'ready') void msgs.reload();
    // a poll was answered or closed: reload, except for the echo of your own vote (already shown in its card)
    if (e.type === 'group-changed' && e.kind === 'trip' && e.id === groupScope.current?.id && Date.now() - ownVoteAt.current > 3000) void msgs.reload();
  });
  // opening the chat reads its alert on the server: ask for the new badge number once. Messages that arrive while it is open
  // make no alert (the server knows the chat is open), so there is nothing more to ask for.
  const opened = (msgs.data?.items.length ?? -1) >= 0;
  useEffect(() => {
    if (opened) refreshUnread();
  }, [opened, id]);
  // ---- earlier messages: the screen opens on the newest ones, and scrolling up near the top loads the page before them,
  // as in any chat app. What has been loaded stays; the screen keeps its place while the older ones are added above.
  const [older, setOlder] = useState<Msg[]>([]);
  const [olderCursor, setOlderCursor] = useState<string | null | undefined>(undefined); // undefined: not known yet; null: no more
  const [loadingOlder, setLoadingOlder] = useState(false);
  const busyOlder = useRef(false);
  const newestPage = useRef<Msg[]>([]);
  const before = (a: Msg, b: Msg) => a.createdAt < b.createdAt || (a.createdAt === b.createdAt && a.id < b.id);
  const inOrder = (rows: Msg[]) => [...new Map(rows.map((m) => [m.id, m])).values()].sort((a, b) => (before(a, b) ? -1 : 1));
  useEffect(() => {
    setOlder([]);
    setOlderCursor(undefined);
    newestPage.current = [];
  }, [id]);
  useEffect(() => {
    const cur = msgs.data?.items;
    if (!msgs.data || !cur) return;
    if (olderCursor === undefined) setOlderCursor(msgs.data.nextCursor ?? null);
    if (!cur.length) {
      newestPage.current = cur;
      return;
    }
    // the newest page is the truth for its own time span (a message staff removed is gone from it); messages that slid out of
    // it as new ones arrived join the earlier ones, so nothing already read disappears
    const start = cur[0];
    const have = new Set(cur.map((m) => m.id));
    const slid = newestPage.current.filter((m) => !have.has(m.id) && before(m, start));
    newestPage.current = cur;
    setOlder((prev) => {
      const kept = prev.filter((m) => before(m, start));
      return kept.length === prev.length && !slid.length ? prev : inOrder([...kept, ...slid]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [msgs.data]);
  const loadOlder = async () => {
    if (!olderCursor || busyOlder.current) return;
    busyOlder.current = true;
    setLoadingOlder(true);
    try {
      const r = await get<{ items: Msg[]; nextCursor: string | null }>(`/v1/conversations/${id}/messages?limit=30&cursor=${encodeURIComponent(olderCursor)}`);
      setOlder((prev) => inOrder([...r.items, ...prev]));
      setOlderCursor(r.nextCursor);
    } catch {
      // the next time the top is reached it asks again
    } finally {
      busyOlder.current = false;
      setLoadingOlder(false);
    }
  };
  // The screen paints first (its top row and a placeholder) and the bubbles follow a moment later: drawing a few dozen bubbles at
  // once, in the same breath as opening the screen, is what made it feel slow to open on Android.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const h = setTimeout(() => setSettled(true), 60); // after the screen's first paint
    return () => clearTimeout(h);
  }, []);
  const shown = settled ? [...older, ...(msgs.data?.items ?? [])] : [];

  const [text, setText] = useState('');
  const boxRef = useRef<{ focus?: () => void; clear?: () => void } | null>(null);
  const [boxKey, setBoxKey] = useState(0); // a new value starts the writing box again, one line tall (after a long message was sent)
  const [composerFocused, setComposerFocused] = useState(false);
  const z = useSmallPhoneShrink(); // narrow phones: the box and the buttons are drawn smaller, as the writing is
  const { inset: keyboard, box: chatBox, onLayout: chatLayout } = useKeyboardOverlap();
  const bottomGap = keyboardGap(keyboard, Math.max(insets.bottom, 10), 0); // no dock here: the chat fills the screen, down to the home bar; the gap slides away with the keyboard
  // leaving by the swipe-back (or the arrow): the keyboard goes down while the screen goes sideways
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('transitionStart' as never, ((e: { data?: { closing?: boolean } }) => e?.data?.closing && Keyboard.dismiss()) as never), [navigation]); // the chat ends at the bottom edge, so the keyboard simply pushes it up by its own height
  // members, dates or place of this group changed: the details load at once; the poll is only a rare safety net while the live connection is up
  const info = useLoad(() => get<GroupInfo>(`/v1/conversations/${id}/info`), [id], 30_000, 'chat:info', { animate: true, live: true });
  const groupScope = useRef<{ kind: 'activity' | 'trip'; id: string } | null>(null);
  groupScope.current = info.data && (info.data.scope === 'activity' || info.data.scope === 'trip') ? { kind: info.data.scope, id: info.data.scopeId } : null;
  useLiveEvents((e) => {
    if (e.type === 'ready' || (e.type === 'group-changed' && e.kind === groupScope.current?.kind && e.id === groupScope.current?.id)) void info.reload();
  });
  useEnterMode(info.data ? (info.data.scope === 'activity' ? 'here' : 'there') : undefined); // an activity group is HERE; trip groups and travel matches are THERE
  const [reportMsg, setReportMsg] = useState<{ id: string; category?: string } | null>(null);
  // press and hold a message: report it (spam is one of the reasons in the report), see who wrote it, or block them
  const [picked, setPicked] = useState<Msg | null>(null);
  // what to do once the message options sheet has fully closed: iOS cannot show a second sheet or alert while the first is still leaving
  const afterPicked = useRef<(() => void) | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const send = useAction(() => void msgs.reload());
  // a refusal (a risky link, a request for money) goes away by itself after a few seconds
  useEffect(() => {
    if (!send.error) return;
    const timer = setTimeout(() => send.setError(null), 6000);
    return () => clearTimeout(timer);
  }, [send.error]);
  // THERE: the trip itself, for the final-dates confirmation under the chat's title
  const tripId = info.data?.scope === 'trip' ? info.data.scopeId : undefined;
  const trip = useLoad(() => (tripId ? get<Trip>(`/v1/trips/${tripId}`) : Promise.resolve(null)), [tripId], undefined, 'chat:trip', { animate: true });
  // the days that already hold another plan of yours (this trip itself left out), dotted on the date poll's calendar like on the create forms
  const planClashes = useClashes(null, null, tripId);
  const planMarks = useMemo(() => planDays(planClashes.all, Date.now()), [planClashes.all, Math.floor(planClashes.now / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  // the dates banner is asked again when the number of messages changes (a note that dates were confirmed arrives as one)
  const seenCount = useRef(-1);
  useEffect(() => {
    const n = msgs.data?.items.length ?? 0;
    if (seenCount.current >= 0 && seenCount.current !== n && tripId) void trip.reload();
    seenCount.current = n;
  }, [msgs.data?.items.length]);
  // the organizer's "+": a date poll or a link
  const [adding, setAdding] = useState<null | 'poll'>(null);
  const [pollTitle, setPollTitle] = useState('');
  const [pollFrom, setPollFrom] = useState('');
  const [pollTo, setPollTo] = useState('');
  const plan = useAction(() => {
    void msgs.reload();
    void trip.reload();
  });
  const pFrom = pollFrom ? parseDay(pollFrom) : null;
  const pTo = pollTo ? parseDay(pollTo) : null;
  // the dates are picked on a calendar: From first (from tomorrow on), then To (not before From)
  const [pollPick, setPollPick] = useState<null | 'from' | 'to'>(null);
  const tomorrow = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 1);
  const [pollMonth, setPollMonth] = useState(tomorrow);
  const openPick = (k: 'from' | 'to') => {
    if (pollPick === k) return setPollPick(null);
    Keyboard.dismiss();
    setPollPick(k);
    setPollMonth((k === 'to' ? pTo ?? pFrom : pFrom) ?? tomorrow);
  };
  const pickDay = (d: Date) => {
    if (pollPick === 'to') {
      setPollTo(isoDay(d));
      setPollPick(null);
    } else {
      setPollFrom(isoDay(d));
      // the To date is kept as it was, even when it now falls before the new From: the organizer is asked to pick a new To (below)
      setPollPick('to'); // next: until when
      setPollMonth(d);
    }
  };
  // opening the poll starts from the trip's current dates (From and To already filled in); the organizer changes them one after the other
  const openPoll = () => {
    if (!pollFrom && !pollTo && conv?.scope === 'trip') {
      const from = conv.startsAt.slice(0, 10);
      const to = conv.endsAt.slice(0, 10);
      if (parseDay(from) && parseDay(from)! >= tomorrow) {
        setPollFrom(from);
        setPollTo(to);
        setPollMonth(parseDay(from)!);
      }
    }
    setAdding('poll');
  };
  const badRange = !!pFrom && !!pTo && pTo < pFrom; // From moved past To: To is kept, but must be changed before posting
  const pollErr = null as string | null;
  const createPoll = async () => {
    const r = await plan.run(() => post(`/v1/conversations/${id}/polls`, { title: pollTitle.trim(), ...(pFrom && { dateStart: dayAtNoon(pFrom).toISOString(), dateEnd: dayAtNoon(pTo ?? pFrom).toISOString() }) }));
    if (r) {
      stick.current = true;
      setAdding(null);
      setPollTitle('');
      setPollFrom('');
      setPollTo('');
      setPollPick(null);
    }
  };
  // a poll's own answers (vote, close, use the dates): if one does not go through, the reason shows inside that poll's card
  const [pollError, setPollError] = useState<{ id: string; message: string } | null>(null);
  const [pollBusy, setPollBusy] = useState<string | null>(null);
  const pollAction = async (pollId: string, fn: () => Promise<unknown>) => {
    setPollBusy(pollId);
    setPollError(null);
    try {
      await fn();
      void msgs.reload();
      void trip.reload();
      void info.reload(); // the group's card and title row show the trip's dates: they move when the dates were just changed
    } catch (e) {
      if (isOutage(e)) showToast(t('Something went wrong. Please try again after some time.'), 'warn', 5000);
      else {
        setPollError({ id: pollId, message: errMsg(e) });
        void msgs.reload(); // the poll may have changed under us (closed, or its dates passed): show it as it is now
        void trip.reload();
        void info.reload();
      }
    } finally {
      setPollBusy(null); // the buttons stop spinning whether it worked or not
    }
  };
  // A vote changes only its own poll: the answer (the new counts and your vote) is put straight into that card, with no reload
  // of the chat, so the other polls on screen do not redraw or flicker. Only a vote that fails reloads (pollAction below).
  const ownVoteAt = useRef(0);
  const [voting, setVoting] = useState<string | null>(null); // a vote in flight: only the Accept / Reject buttons care, never "Use these dates" or "Close poll"
  const vote = async (pollId: string, v: 'accept' | 'reject') => {
    setVoting(pollId);
    setPollError(null);
    ownVoteAt.current = Date.now();
    try {
      type Voted = { accept: number; reject: number; myVote: 'accept' | 'reject' };
      let r: Voted;
      try {
        r = await post<Voted>(`/v1/polls/${pollId}/vote`, { vote: v });
      } catch (e) {
        // the dates overlap another plan of this person: an answer is final, so they are asked first, and only "Accept anyway" records it
        if (!(e instanceof ApiError && e.code === 'POLL_DATES_CLASH')) throw e;
        const sure = await confirmAsync(t('These dates overlap another plan'), e.message, t('Accept anyway'));
        if (!sure) return;
        r = await post<Voted>(`/v1/polls/${pollId}/vote`, { vote: v, acknowledgeClash: true });
      }
      patchCache<NonNullable<typeof msgs.data>>('chat:msgs', [id], (old) => ({ ...old, items: old.items.map((x) => (x.poll?.id === pollId ? { ...x, poll: { ...x.poll, accept: r.accept, reject: r.reject, myVote: r.myVote } } : x)) }));
    } catch (e) {
      if (isOutage(e)) showToast(t('Something went wrong. Please try again after some time.'), 'warn', 5000);
      else {
        setPollError({ id: pollId, message: errMsg(e) });
        void msgs.reload(); // the poll may have changed under us (closed, or its dates passed): show it as it is now
      }
    } finally {
      setVoting(null);
    }
  };
  const closePoll = async (pollId: string, adopt: boolean) => {
    if (adopt) {
      // the organizer is told, before anything changes, that a trip's dates can only be changed a few times in all
      const left = trip.data?.dateChangesLeft;
      const max = trip.data?.dateChangesMax ?? 5;
      const warning = left != null ? t("The trip's dates change right away, for everyone, and every member is told. A trip's dates can only be changed {max} times in all: you have {left} left, and {after} after this one.", { max, left, after: Math.max(0, left - 1) }) : t("The trip's dates change right away, for everyone, and every member is told.");
      if (!(await confirmAsync(t('Use these dates?'), warning, t('Use dates')))) return;
    }
    void pollAction(pollId, () => post(`/v1/polls/${pollId}/close`, { adopt, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
  };
  const confirmAct = useAction(() => {
    void msgs.reload();
    void trip.reload();
  });
  const confirmDates = () => tripId && void confirmAct.run(() => post(`/v1/trips/${tripId}/confirm-dates`));
  const safety = useAction(() => void msgs.reload());
  const list = useRef<FlatList<Msg>>(null);
  // the rows on screen, so earlier messages fade in as the reader reaches them
  const onViewable = useRef(({ viewableItems }: { viewableItems: { key: string }[] }) => setInView(viewableItems.map((v) => v.key))).current;
  const viewability = useRef({ itemVisiblePercentThreshold: 10 }).current;
  const stick = useRef(true);
  const loaded = useRef(false);
  // While the keyboard is moving the list is scrolled by one native animation that starts together with the keyboard, not nudged frame by frame
  // after the writing box has moved (that always arrived a few frames late, so the newest messages briefly slid under the box).
  const kbBusy = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return; // iPhone only: it announces the keyboard before it moves, with how long it takes
    const timers: ReturnType<typeof setTimeout>[] = [];
    const sub = Keyboard.addListener('keyboardWillChangeFrame', (e) => {
      const wasAtBottom = stick.current;
      kbBusy.current = true;
      if (wasAtBottom) list.current?.scrollToEnd({ animated: true });
      timers.push(
        setTimeout(() => {
          kbBusy.current = false;
          stick.current = wasAtBottom;
          if (wasAtBottom) list.current?.scrollToEnd({ animated: false }); // the last few points, exactly
        }, (e.duration || 250) + 60),
      );
    });
    return () => {
      sub.remove();
      timers.forEach(clearTimeout);
    };
  }, []);

  const conv = info.data ?? undefined; // the chat's own details (title, whether it is a trip or an activity, and which)
  // the first time a chat opens, a cue points at its top section: that is where the group info is (once per phone; Settings > Show the tour again brings it back)
  const coach = useCoach();
  const topRef = useCoachRef('chat-top');
  const cued = useRef(false);
  const scopeNow = conv?.scope;
  useEffect(() => {
    if (!scopeNow || cued.current) return;
    cued.current = true;
    AsyncStorage.getItem('ht_cue_chat').then((seen) => {
      if (seen === '1') return;
      AsyncStorage.setItem('ht_cue_chat', '1').catch(() => undefined);
      setTimeout(() => coach.begin([{ id: 'chat-top', title: scopeNow === 'match' ? t('Their profile') : t('Group info'), text: scopeNow === 'match' ? t('Tap the name at the top to see their profile.') : t('Tap the title or the faces at the top to see who is in the group and the details of the plan, and to leave the group.') }]), 900);
    }, () => undefined);
  }, [scopeNow]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = msgs.data?.items.length ?? 0;
  const locked = msgs.error instanceof ApiError && msgs.error.code === 'NOT_A_MEMBER';

  // follow new messages only while the reader is already at the bottom
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    // (while the keyboard moves the list gets shorter: that is not the reader leaving the bottom)
    if (!kbBusy.current) stick.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 80;
    // a few screens before the top (and not while the screen is still settling on its first load): load the earlier messages,
    // so they are already there by the time the reader scrolls up to them
    if (loaded.current && contentOffset.y < 900) void loadOlder();
  };

  // The server marks this chat's alert read when its messages are fetched in front, so nothing is asked again here. What
  // this screen does instead is keep the inbox right while it is out of sight: this chat's newest message (yours too) and
  // the fact that it has been read, so on coming back the list is already in its final order with nothing left to catch up.
  const newest = msgs.data?.items[msgs.data.items.length - 1];
  useEffect(() => {
    if (!newest) return;
    const product = info.data ? (info.data.scope === 'activity' ? 'here' : 'there') : mode; // the inbox list this chat is on
    patchCache<{ items: ConversationRef[] }>('inbox:convs', cursorDeps('/v1/me/conversations', { product }), (old) => ({
      ...old,
      items: old.items.map((cv) => (cv.conversationId === id ? { ...cv, lastMessage: { body: newest.body.slice(0, 140), at: newest.createdAt, from: newest.sender.id === me?.id ? 'You' : newest.sender.displayName } } : cv)),
    }));
    if (inFront.current)
      patchCache<{ items: Notif[]; unreadCount: number }>('inbox:notifs', [product], (old) => {
        const mine = (n: Notif) => n.type === 'chat_message' && n.data?.conversationId === id && !n.readAt;
        const unread = old.items.filter(mine).length;
        if (!unread) return old;
        return { ...old, unreadCount: Math.max(0, old.unreadCount - unread), items: old.items.map((n) => (mine(n) ? { ...n, readAt: new Date().toISOString() } : n)) };
      });
  }, [newest?.id]);

  // Reading a chat takes it off the inbox's unread list at once. The inbox shows a chat as unread from the list of chat ids the
  // server sent (and from its alert rows); the server marks it read when the messages are fetched in front, but the inbox keeps its
  // own remembered copy until it asks again, so without this the dot stayed on after Back. Done when the chat is the screen in
  // front and its messages have arrived, not only when a new message does.
  const readyToRead = !!msgs.data;
  useEffect(() => {
    if (!focused || !readyToRead) return;
    const product = info.data ? (info.data.scope === 'activity' ? 'here' : 'there') : mode;
    patchCache<{ items: Notif[]; unreadCount: number; unreadChatIds?: string[] }>('inbox:notifs', [product], (old) => {
      const mine = (n: Notif) => n.type === 'chat_message' && n.data?.conversationId === id && !n.readAt;
      const unreadRows = old.items.filter(mine).length;
      const listed = old.unreadChatIds?.includes(id) ?? false;
      if (!unreadRows && !listed) return old;
      return {
        ...old,
        unreadCount: Math.max(0, old.unreadCount - Math.max(unreadRows, listed ? 1 : 0)),
        unreadChatIds: old.unreadChatIds?.filter((x) => x !== id),
        items: old.items.map((n) => (mine(n) ? { ...n, readAt: new Date().toISOString() } : n)),
      };
    });
    refreshUnread();
  }, [focused, readyToRead, id, info.data?.scope]);

  const sending = useRef(false);
  // The keyboard can still hand over letters typed in the instant of the tap (fast typing, a word it was fixing), as one more change that
  // starts with the text just sent. Those are not new typing: the sent part is dropped, so the box stays empty (or keeps only what came after).
  const lastSent = useRef<{ body: string; until: number } | null>(null);
  const onType = (v: string) => {
    const ls = lastSent.current;
    if (ls && Date.now() < ls.until && v.startsWith(ls.body)) {
      const rest = v.slice(ls.body.length).replace(/^\s+/, '');
      setText(rest);
      if (!rest) boxRef.current?.clear?.();
      return;
    }
    setText(v);
  };
  const submit = async () => {
    const body = text.trim();
    if (!body || sending.current) return; // a second tap before the screen redraws must not send it twice
    sending.current = true;
    stick.current = true;
    lastSent.current = { body, until: Date.now() + 400 };
    // clear the box at once, on the phone's side too: if it waits for the server, letters typed meanwhile (or the keyboard's own
    // last word fix) land after the clear and the sent text comes back in the field
    const tall = body.includes('\n') || body.length > 36;
    setText('');
    boxRef.current?.clear?.();
    if (tall) setBoxKey((k) => k + 1);
    try {
      const r = await send.run(() => post(`/v1/conversations/${id}/messages`, { body }));
      if (!r) setText((cur) => (cur.trim() ? cur : body)); // on failure the text comes back so nothing is lost
    } finally {
      sending.current = false;
      if (tall) setTimeout(() => boxRef.current?.focus?.(), 30);
    }
  };

  const leave = async () => {
    if (!conv) return;
    if (await confirmAsync(conv.scope === 'trip' ? t('Leave this group and the trip?') : t('Leave this group and the activity?'), conv.scope === 'trip' ? t('Leaving the group also takes you out of the trip.') : t('Leaving the group also takes you out of the activity.'), t('Leave'), true)) {
      const r = await send.run(() => post(conv.scope === 'trip' ? `/v1/trips/${conv.scopeId}/leave` : `/v1/activities/${conv.scopeId}/leave`));
      if (r) router.back();
    }
  };

  const block = async (m: Msg) => {
    if (await confirmAsync(t('Block {name}?', { name: m.sender.displayName }), t("Their messages will be hidden from you and they can't contact you, in HERE or THERE."), t('Block'), true)) {
      const r = await safety.run(() => post('/v1/blocks', { userId: m.sender.id }));
      if (r) setNote(t('You blocked {name}. Their messages are hidden, and you can unblock them in Settings > Reports & Blocked.', { name: m.sender.displayName }));
    }
  };

  // chatting is for verified adults only
  // A member who must verify again (an admin asked, or it ran out) keeps the chat they are in: no writing box, a "Get verified" button in its place.
  const needsVerify = msgs.error instanceof ApiError && (msgs.error.code === 'VERIFICATION_REQUIRED' || msgs.error.code === 'ADULT_REQUIRED');

  // the host cancelled: the chat is terminated with the activity
  if (msgs.data?.ended && conv?.scope === 'match')
    return (
      <Screen hasHeader>
        <Empty title={t('This chat has ended')} />
        <Btn title={t('Back')} variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  if (msgs.data?.ended)
    return (
      <Screen hasHeader>
        <Empty title={t('This chat has ended')} />
        {conv ? <Btn title={conv.scope === 'trip' ? t('View trip') : t('View activity')} variant="secondary" onPress={() => go(conv.scope === 'trip' ? `/trip/${conv.scopeId}` : `/activity/${conv.scopeId}`)} /> : null}
      </Screen>
    );

  if (locked)
    return (
      <Screen hasHeader>
        <Empty title={t('Chat is for approved members')} />
      </Screen>
    );

  const amHost = !!info.data?.members.find((m) => m.isMe && m.role === 'host');
  // the trip's dates can only change before it starts, and only a few times in all: when they cannot, no poll offers its dates
  const datesLocked = !trip.data ? null : new Date(trip.data.dateStart) <= new Date() ? t('The trip has started, so its dates can no longer be changed.') : trip.data.dateChangesLeft === 0 ? t('The dates of this trip have been changed {max} times already, which is the most allowed.', { max: trip.data.dateChangesMax ?? 5 }) : null;
  const them = info.data?.members.find((m) => !m.isMe);
  const endMatch = async () => {
    if (await confirmAsync(t('End this chat?'), t('It closes for both of you and cannot be reopened.'), t('End chat'), true)) {
      const r = await send.run(() => post(`/v1/me/travel-match/chats/${id}/end`));
      if (r) router.back();
    }
  };
  const menu = conv?.scope === 'match' ? [
    ...(them ? [{ label: t('View profile'), onSelect: () => go(`/user/${them.id}`) }] : []),
    { label: t('Safety tools'), onSelect: () => go('/safety') },
    { label: t('End chat'), danger: true, onSelect: () => void endMatch() },
  ] : [
    { label: t('Group info'), onSelect: () => go(`/group/${id}`) },
    ...(conv ? [{ label: conv.scope === 'trip' ? t('View trip') : t('View activity'), onSelect: () => go(conv.scope === 'trip' ? `/trip/${conv.scopeId}` : `/activity/${conv.scopeId}`) }] : []),
    { label: t('Safety tools'), onSelect: () => go('/safety') },
    // hosts cannot leave their own group: they cancel the activity instead (see Group info)
    // nothing to leave once it is over (by its status or by the clock) or called off
    ...(amHost || (conv && (['completed', 'cancelled', 'archived'].includes(conv.status) || +new Date(conv.endsAt) < Date.now())) ? [] : [{ label: t('Leave group'), danger: true, onSelect: leave }]),
  ];
  const closedText =
    info.data?.status === 'archived'
      ? t('This chat is archived: read only.')
      : info.data?.status === 'completed'
        ? t('This activity has ended: read only.')
        : t('This conversation is closed.');

  return (
    // on tablets and desktops the conversation is a centred, readable column rather than edge to edge
    <>
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: c.bg }}>
    <Animated.View ref={chatBox} onLayout={chatLayout} style={{ flex: 1, width: '100%', maxWidth: sc(760), backgroundColor: c.bg, paddingBottom: keyboard }}>
      <Stack.Screen options={{ title: conv?.title ?? t('Group chat') }} />
      {/* the chat's own top row: back, who it is (tap for group info), and the menu; a line under it */}
      <View style={{ paddingTop: statusTop(insets.top) + 8, paddingHorizontal: sph(16) }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', minHeight: sc(44) }}>
          <View style={{ width: sc(44), minHeight: sc(44), justifyContent: 'center' }}>
            <BackArrow />
          </View>
          <Pressable ref={topRef} collapsable={false} accessibilityRole="button" accessibilityLabel={t('{title}. Open group info', { title: conv?.title ?? t('Group') })} onPress={() => (conv?.scope === 'match' && them ? go(`/user/${them.id}`) : go(`/group/${id}`))} style={{ flex: 1, alignItems: 'center', gap: sp(6), minHeight: sc(44), paddingTop: sp(4) }}>
            {/* the whole top section opens the group info (or the person, in a travel match): the little arrow says it is a button */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(2), maxWidth: '100%' }}>
              <Text numberOfLines={1} style={{ flexShrink: 1, color: c.text, fontWeight: '500', fontSize: 20, lineHeight: 27 }}>{conv?.title ?? t('Group chat')}</Text>
              <Ionicons name="chevron-forward" size={sc(18)} color={c.muted} />
            </View>
            {info.data && conv?.scope !== 'match' && info.data.members.length > 0 ? (
              <View accessibilityLabel={tn(info.data.members.length, '{n} person', '{n} people')} style={{ flexDirection: 'row', alignItems: 'center' }}>
                {info.data.members.slice(0, 4).map((mb, k) => (
                  <View key={mb.id} style={{ marginLeft: k ? -sc(10) : 0, borderRadius: sc(16), borderWidth: 2, borderColor: c.bg }}>
                    <Avatar name={mb.displayName} uri={mb.photoUrl} size={28} />
                  </View>
                ))}
                {info.data.members.length > 4 ? (
                  <View style={{ marginLeft: -sc(10), minWidth: sc(32), height: sc(32), borderRadius: sc(16), paddingHorizontal: sph(6), backgroundColor: c.forest, borderWidth: 2, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontSize: 12, lineHeight: 16, fontWeight: '600', includeFontPadding: false }}>{info.data.members.length - 4}+</Text>
                  </View>
                ) : null}
              </View>
            ) : (
              <Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>{conv?.scope === 'match' ? `${t('Travel match')}${conv.place ? ` · ${conv.place}` : ''}` : conv?.scope === 'trip' ? t('Trip group') : t('Activity group')}</Text>
            )}
          </Pressable>
          <View style={{ width: sc(44), alignItems: 'flex-end' }}>
            <Menu popover items={menu} />
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: c.line, marginTop: sp(10) }} />
      </View>
      {/* pinned and slim: a note about the last action, and (only while someone still has to confirm) the final dates */}
      {note || (trip.data?.datesState === 'proposed' && trip.data.status !== 'completed' && trip.data.status !== 'cancelled' && (trip.data.datesConfirmedCount ?? 0) < trip.data.members) ? (
        <View style={{ paddingHorizontal: sph(16), paddingTop: sp(6), gap: sp(6) }}>
          {note ? <Banner tone="ok">{note}</Banner> : null}
          {trip.data?.datesState === 'proposed' && trip.data.status !== 'completed' && trip.data.status !== 'cancelled' && (trip.data.datesConfirmedCount ?? 0) < trip.data.members ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(8), borderRadius: sc(999), backgroundColor: c.accentSoft, paddingLeft: sph(12), paddingRight: sph(4), paddingVertical: sp(4) }}>
              <Ionicons name="calendar-outline" size={sc(14)} color={c.forest} />
              <Text numberOfLines={2} style={{ flex: 1, color: c.text, fontSize: 12, lineHeight: 16 }}>
                <Text style={{ fontWeight: '800' }}>{t('Final dates {dates}', { dates: dateSpan(trip.data.dateStart, trip.data.dateEnd) })}</Text> · {t('{done} of {total} confirmed', { done: trip.data.datesConfirmedCount ?? 0, total: trip.data.members })}{trip.data.myDatesConfirmed ? <Ionicons name="checkmark-circle" size={sc(13)} color={c.green} /> : null}
              </Text>
              {trip.data.isMember && !trip.data.myDatesConfirmed ? (
                <Pressable accessibilityRole="button" accessibilityLabel={t('Confirm you can travel on these dates')} disabled={plan.busy} onPress={confirmDates} hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }} style={({ pressed }) => [{ height: sc(28), paddingHorizontal: sph(12), borderRadius: sc(999), backgroundColor: c.forest, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.85 }]}>
                  <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12, includeFontPadding: false }}>{t('Confirm')}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* a recycling list: only the messages near the screen are drawn, so a chat with thousands of messages stays light. When earlier
          messages are added above, the list keeps the reader on the same message by itself (maintainVisibleContentPosition). */}
      <FlatList
        ref={list}
        data={shown}
        extraData={`${amHost}${plan.busy}${me?.id}`}
        keyExtractor={(m) => m.id}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: sph(16), paddingVertical: sp(12) }}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps={keyboardTaps}
        // Android draws fewer bubbles at a time (it is slower at it); the list fills in as you scroll
        overScrollMode="always"
        initialNumToRender={Platform.OS === 'android' ? 14 : 30}
        windowSize={Platform.OS === 'android' ? 7 : 11}
        maxToRenderPerBatch={Platform.OS === 'android' ? 8 : 12}
        removeClippedSubviews={Platform.OS === 'android'}
        maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
        // the list gets shorter when the writing box grows to several lines (and taller when it shrinks, or the keyboard goes): a reader who was at
        // the bottom stays at the bottom, so the newest message is never left half hidden behind the box
        onLayout={() => {
          if (stick.current && !kbBusy.current) list.current?.scrollToEnd({ animated: false });
        }}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={viewability}
        ItemSeparatorComponent={RowGap}
        onContentSizeChange={() => {
          if (!stick.current) return;
          // the first load jumps to the latest message; later ones glide
          list.current?.scrollToEnd({ animated: loaded.current });
          // Android measures the last bubbles a moment later than this call, which left the newest one half hidden under the bottom edge: go to the end once more when they have their final size
          if (!loaded.current) setTimeout(() => stick.current && list.current?.scrollToEnd({ animated: false }), 80);
          if (msgs.data) loaded.current = true;
        }}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', gap: sp(8), alignItems: 'flex-start', backgroundColor: c.sand, borderRadius: sc(14), padding: sp(10), marginBottom: sp(6) }}>
              <Ionicons name="lock-closed-outline" size={sc(16)} color={c.forest} style={{ marginTop: 1 }} />
              <Text style={{ flex: 1, color: c.text, fontSize: 12, lineHeight: 16 }}>{t('Only approved members can see this chat. Meet at public venues, and report anything that feels wrong. Hold a message to report or block.')}</Text>
            </View>
            {/* The top of the history. While there are earlier messages it is a fixed-height area: grey message shapes while they load,
                empty otherwise, so it never changes size and nothing moves when loading starts. At the very first message it becomes a line. */}
            {olderCursor ? (
              <View style={{ height: sc(164), overflow: 'hidden' }}>{loadingOlder ? <SkeletonChat compact /> : null}</View>
            ) : older.length > 0 && olderCursor === null ? (
              <View style={{ height: sc(34), alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: c.muted, fontSize: 12 }}>{t('Start of the conversation')}</Text>
              </View>
            ) : null}
            {((msgs.loading && !msgs.data) || !settled) && <SkeletonChat />}
            {msgs.data?.items.length === 0 && <Txt variant="muted" style={{ textAlign: 'center' }}>{t('No messages yet. Say hi')}</Txt>}
          </View>
        }
        renderItem={({ item: m, index: i }) => {
          const earlierBatch = i < older.length; // loaded above the newest page: it fades in when scrolled to
          const mine = m.sender.id === me?.id;
          const newDay = i === 0 || dayLabel(shown[i - 1].createdAt) !== dayLabel(m.createdAt);
          // in a run of messages from one person the name shows once, on the first
          const showName = !mine && (newDay || shown[i - 1].sender.id !== m.sender.id);
          const day = newDay ? (
            <View style={{ alignSelf: 'center', backgroundColor: c.infoBg, borderRadius: sc(999), paddingHorizontal: sph(10), paddingVertical: 2, marginVertical: sp(8) }}>
              <Text style={{ color: c.muted, fontSize: 12, fontWeight: '700' }}>{dayLabel(m.createdAt)}</Text>
            </View>
          ) : null;
          if (m.kind === 'system')
            return (
              <Appear id={m.id} animate={loaded.current} gate={earlierBatch} style={{ gap: sc(3) }}>
                {day}
                <View style={{ alignSelf: 'center', maxWidth: '88%', backgroundColor: c.accentSoft, borderRadius: sc(12), paddingHorizontal: sph(12), paddingVertical: sp(6), marginVertical: sp(4) }}>
                  <Text style={{ color: c.text, fontSize: 12, lineHeight: 16, textAlign: 'center' }}>{m.body}</Text>
                </View>
              </Appear>
            );
          if (m.kind === 'poll')
            return (
              <Appear id={m.id} animate={loaded.current} gate={earlierBatch} style={{ gap: sc(3) }}>
                {day}
                <PollCard m={m} amHost={amHost} busy={!!m.poll && pollBusy === m.poll.id} voting={!!m.poll && voting === m.poll.id} error={m.poll && pollError?.id === m.poll.id ? pollError.message : null} datesLocked={datesLocked} current={conv && conv.scope === 'trip' ? { start: conv.startsAt, end: conv.endsAt } : null} onVote={(v) => void vote(m.poll!.id, v)} onClose={(adopt) => void closePoll(m.poll!.id, adopt)} />
              </Appear>
            );
          return (
            <Appear id={m.id} animate={loaded.current} gate={earlierBatch} style={{ gap: sc(3) }}>
              {day}
              <Bubble m={m} mine={mine} showName={showName} newDay={newDay} onPick={setPicked} />
            </Appear>
          );
        }}
      />

      <View style={{ paddingHorizontal: sph(16) }}>
        <ErrorBanner message={send.error ?? safety.error ?? confirmAct.error ?? (msgs.error && !locked && !needsVerify ? msgs.error.message : null)} />
      </View>
      {needsVerify ? (
        <Animated.View style={{ padding: sp(16), gap: sp(10), paddingBottom: Animated.add(bottomGap, 16) }}>
          <Banner>{t('Verify your identity again to read and write in this chat.')}</Banner>
          <Btn title={t('Get verified')} onPress={() => go('/verify')} />
        </Animated.View>
      ) : msgs.data && !msgs.data.writable ? (
        <Animated.View style={{ padding: sp(16), paddingBottom: Animated.add(bottomGap, 16) }}>
          <Banner>{closedText}</Banner>
        </Animated.View>
      ) : (
        <Animated.View style={{ flexDirection: 'row', gap: Math.round(12 * z), alignItems: 'flex-end', paddingHorizontal: Math.round(16 * z), paddingTop: sp(6), paddingBottom: Animated.add(bottomGap, 8) }}>
          {amHost && conv?.scope === 'trip' ? (
            <Pressable accessibilityRole="button" accessibilityLabel={t('Add a date poll')} hitSlop={4} onPress={openPoll} style={({ pressed }) => [{ width: Math.max(40, Math.round(44 * z)), height: Math.max(40, Math.round(44 * z)), marginBottom: sp(4), borderRadius: sc(22), borderWidth: 1.5, borderColor: c.forest, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.8 }]}>
              <Ionicons name="add" size={sc(22)} color={c.forest} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <TextInput
              key={boxKey}
              ref={boxRef}
              accessibilityLabel={t('Write a message')}
              value={text}
              onChangeText={(v) => {
                onType(v);
                if (send.error) send.setError(null); // the refusal was about the old text
              }}
              // the hint goes as soon as the field is active (keyboard up, cursor blinking), and comes back if it is left empty
              placeholder={composerFocused ? '' : t('Say something…')}
              placeholderTextColor={c.placeholder}
              onFocus={() => setComposerFocused(true)}
              onBlur={() => setComposerFocused(false)}
              maxLength={2000}
              multiline
              scrollEnabled
              {...({ showsVerticalScrollIndicator: false } as Record<string, unknown>)} // no scroll bar on the writing box (the iPhone's field takes this like a scroll view; it is not in the typed list)
              style={{ width: '100%', minHeight: Math.max(44, Math.round(52 * z)), maxHeight: sc(150),  borderWidth: mode === 'there' ? 0 : 1, borderColor: c.line, borderRadius: sc(28), backgroundColor: c.surface, color: c.text, paddingHorizontal: Math.round(22 * z), paddingVertical: Math.round(12 * z), textAlignVertical: 'center', fontSize: mode === 'there' ? 16 : 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: sc(3) }, elevation: 1 }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Send message')}
            accessibilityState={{ disabled: !text.trim() || send.busy }}
            disabled={!text.trim() || send.busy}
            onPress={submit}
            style={{ width: Math.max(44, Math.round(52 * z)), height: Math.max(44, Math.round(52 * z)), borderRadius: sc(26), backgroundColor: c.forest, alignItems: 'center', justifyContent: 'center', opacity: !text.trim() || send.busy ? 0.45 : 1 }}
          >
            {/* the paper plane's weight sits to the left, so it is nudged to look centred in the circle */}
            <Ionicons name="send" size={sc(20)} color="#fff" style={{ marginLeft: sc(3), marginBottom: 1 }} />
          </Pressable>
        </Animated.View>
      )}
      <ReportSheet target={reportMsg ? { type: 'message', id: reportMsg.id, category: reportMsg.category } : null} onClose={() => setReportMsg(null)} />
      <Sheet visible={adding === 'poll'} title={t('Date poll')} onClose={() => { setAdding(null); setPollPick(null); }}>
        <Field label={t('Question')} placeholder={t('Can everyone travel on these dates?')} value={pollTitle} onChangeText={setPollTitle} maxLength={120} />
        {/* the organizer is told, here and before choosing dates, that a trip's dates can only change a few times in all */}
        <Banner tone="warn">
          {datesLocked ?? t("You can only change this trip's dates {max} times in all, and only until it starts. You have {left} left.", { max: trip.data?.dateChangesMax ?? 5, left: trip.data?.dateChangesLeft ?? trip.data?.dateChangesMax ?? 5 })}
        </Banner>
        {/* the dates are picked on a calendar (both optional): tap From or To */}
        <View style={{ flexDirection: 'row', gap: sp(10) }}>
          {([['from', t('From (optional)'), pFrom, datesLocked !== null], ['to', t('To (optional)'), pTo, !pFrom || datesLocked !== null]] as const).map(([k, label, d, locked]) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${d ? shortDay(d) : t('not chosen')}`}
              accessibilityState={{ disabled: locked, selected: pollPick === k }}
              disabled={locked}
              onPress={() => openPick(k)}
              style={{ flex: 1, minHeight: sc(56), borderRadius: sc(16), borderWidth: 1.5, borderColor: pollPick === k ? c.forest : k === 'to' && badRange ? c.danger : c.line, backgroundColor: c.surface, paddingHorizontal: sph(14), paddingVertical: sp(8), justifyContent: 'center', opacity: locked ? 0.5 : 1 }}
            >
              <Text style={{ color: c.muted, fontSize: 12 }}>{label}</Text>
              <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>{d ? shortDay(d) : t('Select date')}</Text>
            </Pressable>
          ))}
        </View>
        {pollPick ? (
          <MonthCalendar month={pollMonth} onMonth={setPollMonth} range={{ from: pFrom, to: pTo }} selected={(pollPick === 'to' ? pTo : pFrom) ?? new Date(0)} min={pollPick === 'to' && pFrom ? pFrom : tomorrow} max={lastPlanningDay(12)} onPick={pickDay} marks={planMarks} />
        ) : null}
        {pFrom ? <Btn title={t('Clear the dates')} variant="ghost" small onPress={() => { setPollFrom(''); setPollTo(''); setPollPick(null); }} /> : null}
        {badRange ? <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 12, lineHeight: 17, fontWeight: '600' }}>{t('The To date is before the From date. Pick a new To date.')}</Text> : null}
        <ErrorBanner message={plan.error} />
        <Btn title={t('Post poll')} onPress={createPoll} loading={plan.busy} disabled={pollTitle.trim().length < 3 || !!pollErr || badRange} />
      </Sheet>
      <Sheet visible={!!picked} title={picked ? t('Message from {name}', { name: picked.sender.displayName }) : ''} onClose={() => setPicked(null)} onClosed={() => { const next = afterPicked.current; afterPicked.current = null; next?.(); }}>
        <Txt variant="muted" numberOfLines={3}>{picked?.body}</Txt>
        {picked?.sender.blocked ? null : <Btn title={t('View profile')} variant="secondary" onPress={() => { const m = picked!; setPicked(null); go(`/user/${m.sender.id}`); }} />}
        <Btn title={t('Report message')} variant="secondary" onPress={() => { const m = picked!; afterPicked.current = () => setReportMsg({ id: m.id }); setPicked(null); }} />
        {picked?.sender.blocked ? null : <Btn title={t('Block {name}', { name: picked?.sender.displayName ?? '' })} variant="danger" onPress={() => { const m = picked!; afterPicked.current = () => void block(m); setPicked(null); }} />}
      </Sheet>
    </Animated.View>
    </View>
    </>
  );
}
