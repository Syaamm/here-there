import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text } from '@/components/ScaledText';
import { AcctCard, AcctScreen, StatusTag } from '@/components/AccountParts';
import { SkeletonReportRow } from '@/components/Skeleton';
import { Btn, Empty, ErrorBanner, Spinner, Txt } from '@/components/ui';
import { del, get, post, type MyAppeal } from '@/lib/api';
import { confirmAsync } from '@/lib/confirm';
import { useMe } from '@/lib/auth';
import { useAction, useLoad, useRefresh } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { PagedTail, useCursorList } from '@/lib/paged';
import { keyOf, markSeen, needsDot, readSeen } from '@/lib/reportsSeen';
import { useTheme } from '@/lib/theme';
import { reportedFor } from '@/lib/constants';
import { dateText } from '@/lib/format';


import { sc, sp, sph } from '@/lib/scale';
type AboutMe = { id: string; category: string; targetType: string; about?: { kind: 'message' | 'activity' | 'trip' | 'profile'; text: string | null } | null; taken?: { warning: string | null; messageRemoved: string | null }; decidedAt: string | null; decision: string | null; canAppeal: boolean; appeal: { id: string; state: 'open' | 'upheld' | 'rejected'; decision: string | null } | null };
type Blocked = { userId: string; displayName?: string };
type Tone = 'warn' | 'ok' | 'bad' | 'neutral';
/** The conversation with a moderator about an open appeal, and a box to answer them. */
function AppealThread({ a, onSent }: { a: MyAppeal; onSent: () => void }) {
  const { c } = useTheme();
  const { t } = useT();
  const [text, setText] = useState('');
  const send = useAction();
  const thread = a.thread ?? [];
  if (thread.length === 0) return null;
  const lastFromStaff = thread[thread.length - 1].fromStaff;
  return (
    <View style={{ gap: sp(6), marginTop: sp(4) }}>
      {thread.map((m) => (
        <View key={m.id} style={{ alignSelf: m.fromStaff ? 'flex-start' : 'flex-end', maxWidth: '90%', backgroundColor: m.fromStaff ? c.accentSoft : c.accent, borderRadius: sc(12), paddingVertical: sp(8), paddingHorizontal: sph(12) }}>
          <Text style={{ color: m.fromStaff ? c.text : '#fff', fontSize: 16, lineHeight: 23 }}>{m.body}</Text>
        </View>
      ))}
      {a.state === 'open' && lastFromStaff ? (
        <>
          <TextInput value={text} onChangeText={setText} placeholder={t('Write your answer')} placeholderTextColor={c.muted} multiline maxLength={1000} accessibilityLabel={t('Your answer')} style={{ borderWidth: 1, borderColor: c.line, borderRadius: sc(12), padding: sp(12), minHeight: sc(48), color: c.text, fontSize: 16 }} />
          <ErrorBanner message={send.error} />
          <Btn title={t('Send answer')} small disabled={send.busy || text.trim().length < 2} onPress={() => send.run(async () => { await post(`/v1/me/appeals/${a.id}/reply`, { message: text.trim() }); setText(''); onSent(); })} style={{ alignSelf: 'flex-start' }} />
        </>
      ) : null}
    </View>
  );
}

/** how many of each list show before "See all" */
const PREVIEW = 3;

/** The status of a decision about you, as the chips say it: Warning (new, not asked for a review yet), Appealed + Waiting for decision, Accepted, Rejected. */
function statusOf(state: string): { chips: { label: string; tone: Tone }[] } {
  if (state === 'new') return { chips: [{ label: 'Warning', tone: 'bad' }] };
  if (state === 'open') return { chips: [{ label: 'Appealed', tone: 'neutral' }, { label: 'Waiting for decision', tone: 'warn' }] };
  if (state === 'upheld') return { chips: [{ label: 'Accepted', tone: 'ok' }] };
  if (state === 'rejected') return { chips: [{ label: 'Rejected', tone: 'bad' }] };
  return { chips: [] };
}

/** A small red dot: this is new since you last looked. */
function NewDot() {
  const { c } = useTheme();
  const { t } = useT();
  return <View accessible accessibilityLabel={t('New')} style={{ width: sc(9), height: sc(9), borderRadius: sc(5), backgroundColor: c.danger }} />;
}

/**
 * Reports and Blocked on one page. Reports: the decisions about you (what it was about and what was decided, never who reported) with
 * their status, and the requests for a review you sent and what became of them. A red dot marks what is new. Blocked: the people you
 * blocked, with Unblock.
 */
export default function ReportsAndBlocked() {
  const { t } = useT();
  const { c } = useTheme();
  const r = useRouter();
  const { me } = useMe();
  const [tab, setTab] = useState<'reports' | 'blocked'>('reports');
  // Each section shows its first few; "See all" opens the whole list in place, and only then are the next pages fetched, as you scroll
  const [allReports, setAllReports] = useState(false);
  const [allRequests, setAllRequests] = useState(false);
  const reports = useCursorList<AboutMe>('/v1/me/reports-about-me', {}, 'me:reports-about-me', { pauseMore: !allReports });
  const appeals = useCursorList<MyAppeal>('/v1/me/appeals', {}, 'me:appeals', { pauseMore: !allRequests });
  const blocks = useCursorList<Blocked>('/v1/blocks', {}, 'blocks');
  const unblock = useAction(() => void blocks.reload());
  // opened from an alert about one decision or one review request: that one comes first and is marked
  const { reportId, appealId } = useLocalSearchParams<{ reportId?: string; appealId?: string }>();
  // the decision the alert is about is asked for by its id, so it is shown whichever page of the list it is on
  const focused = useLoad(() => (reportId ? get<AboutMe>(`/v1/me/reports-about-me/${reportId}`).catch(() => null) : Promise.resolve(null)), [reportId], undefined, reportId ? 'me:report-about-me' : undefined);
  const { refreshing, onRefresh } = useRefresh(() => Promise.all([reports.reload(), appeals.reload(), blocks.reload(), focused.reload()]));
  const listed = reports.data?.items ?? [];
  const items = [...(focused.data && !listed.some((x) => x.id === focused.data!.id) ? [focused.data, ...listed] : listed)].sort((x, y) => Number(y.id === reportId) - Number(x.id === reportId));
  const shownItems = allReports ? items : items.slice(0, PREVIEW);
  // a request about a report is shown on that report; the others (a warning, a removed message, a removal, an identity check) have their own list
  const requests = (appeals.data?.items ?? []).filter((a) => a.kind !== 'report').sort((x, y) => Number(y.id === appealId) - Number(x.id === appealId));
  const shownRequests = allRequests ? requests : requests.slice(0, PREVIEW);
  const people = blocks.data?.items ?? [];
  const tabs: ['reports' | 'blocked', string][] = [['reports', t('Reports')], ['blocked', t('Blocked')]];

  // what you had already seen when this page opened (the dots show for the rest), and everything on the page is seen when you leave it
  const [seen, setSeen] = useState<Set<string> | null>(null);
  useEffect(() => {
    if (me) void readSeen(me.id).then(setSeen);
  }, [me?.id]);
  const stateOfReport = (x: AboutMe) => (x.appeal ? x.appeal.state : x.canAppeal ? 'new' : 'decided');
  const allKeys = useRef<string[]>([]);
  allKeys.current = [...items.map((x) => keyOf('report', x.id, stateOfReport(x))), ...requests.map((a) => keyOf('appeal', a.id, a.state))];
  useFocusEffect(
    useCallback(
      () => () => {
        if (me) void markSeen(me.id, allKeys.current);
      },
      [me?.id],
    ),
  );
  const isNew = (key: string, state: string) => !!seen && needsDot(state) && !seen.has(key);

  // the highlighted row reaches out over the card's padding (negative margin), so its text stays in line with the other rows
  const Row = ({ title, state, dot, last, focus, children }: { title: string; state: string; dot: boolean; last: boolean; /** the one the alert was about */ focus?: boolean; children?: React.ReactNode }) => (
    <View style={[{ paddingVertical: sp(16), gap: sp(6), borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }, focus ? { backgroundColor: c.accentSoft, borderRadius: sc(20), paddingHorizontal: sph(12), marginHorizontal: -sph(12), marginVertical: sp(4), borderBottomWidth: 0 } : null]}>
      <View style={{ flexDirection: 'row', gap: sp(8), alignItems: 'center' }}>
        {dot ? <NewDot /> : null}
        <Text style={{ color: c.text, fontSize: 16, lineHeight: 22, fontWeight: '500', flex: 1 }}>{title}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: sp(6), flexWrap: 'wrap' }}>
        {statusOf(state).chips.map((s) => (
          <StatusTag key={s.label} label={t(s.label)} tone={s.tone === 'neutral' ? 'warn' : s.tone} />
        ))}
      </View>
      {children}
    </View>
  );

  return (
    <AcctScreen title={t('Reports & Blocked')} onRefresh={onRefresh} refreshing={refreshing}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: c.sand, borderRadius: sc(28), padding: sp(4), gap: sp(4) }}>
        {tabs.map(([v, label]) => {
          const on = tab === v;
          return (
            <Pressable key={v} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={() => setTab(v)} style={{ flex: 1, minHeight: sc(44), borderRadius: sc(24), alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.surface : 'transparent' }}>
              <Text style={{ color: on ? c.text : c.muted, fontWeight: on ? '600' : '500', fontSize: 16 }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'reports' ? (
        <>
          <Txt variant="muted">{t('Decisions about you, and the reviews you asked for. You can ask for a review once for each decision.')}</Txt>
          <ErrorBanner message={reports.error?.message ?? appeals.error?.message} />
          {(reports.loading && !reports.data) || (appeals.loading && !appeals.data) ? (
            <AcctCard style={{ paddingVertical: sp(6), gap: 0 }}>
              <View accessibilityRole="progressbar" accessibilityLabel={t('Loading')}>
                <SkeletonReportRow />
                <SkeletonReportRow />
                <SkeletonReportRow last />
              </View>
            </AcctCard>
          ) : null}
          {reports.data && appeals.data && items.length === 0 && requests.length === 0 && (
            <Empty icon="shield-checkmark-outline" title={t('Nothing to show')}>{t('If a moderator decides something about you, or you ask for a review, it shows up here.')}</Empty>
          )}

          {items.length > 0 ? (
            <>
              <Txt variant="h3">{t('Decisions about you')}</Txt>
              <AcctCard style={{ paddingVertical: sp(6), gap: 0 }}>
                {shownItems.map((x, i) => {
                  const state = stateOfReport(x);
                  return (
                    <Row key={x.id} focus={x.id === reportId} title={`${t('You were reported for')}: ${t(reportedFor(x.category))}`} state={state} dot={isNew(keyOf('report', x.id, state), state)} last={i === shownItems.length - 1}>
                      {x.about ? <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>{x.about.kind === 'profile' ? t('About your profile') : x.about.kind === 'message' ? t('About this message: “{text}”', { text: x.about.text ?? t('(no longer available)') }) : x.about.kind === 'trip' ? t('About this trip: {text}', { text: x.about.text ?? t('(no longer available)') }) : t('About this activity: {text}', { text: x.about.text ?? t('(no longer available)') })}</Text> : null}
                      {x.decidedAt ? <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>{t('Decided {date}', { date: dateText(x.decidedAt) })}</Text> : null}
                      {x.taken?.warning ? <Text style={{ color: c.text, fontSize: 16, lineHeight: 23 }}>{t('You were sent a warning: {text}', { text: x.taken.warning })}</Text> : null}
                      {x.taken?.messageRemoved ? <Text style={{ color: c.text, fontSize: 16, lineHeight: 23 }}>{t('The message was removed: {text}', { text: x.taken.messageRemoved })}</Text> : null}
                      {x.decision ? <Text style={{ color: c.text, fontSize: 16, lineHeight: 23 }}>{x.decision}</Text> : null}
                      {x.appeal?.decision ? <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>{t('Review: {text}', { text: x.appeal.decision })}</Text> : null}
                      {x.canAppeal ? <Btn title={t('Ask for a review')} variant="secondary" small onPress={() => r.push(`/appeal?kind=report&targetId=${x.id}` as never)} style={{ alignSelf: 'flex-start', marginTop: sp(4) }} /> : null}
                    </Row>
                  );
                })}
                {allReports && reports.hasMore ? (
                  <View accessibilityRole="progressbar" accessibilityLabel={t('Loading')}>
                    <SkeletonReportRow last />
                  </View>
                ) : null}
              </AcctCard>
              {items.length > PREVIEW || reports.hasMore ? <Btn title={allReports ? t('Show less') : t('See all')} variant="secondary" small onPress={() => setAllReports((v) => !v)} style={{ alignSelf: 'flex-start' }} /> : null}
            </>
          ) : null}

          {requests.length > 0 ? (
            <>
              <Txt variant="h3">{t('Your review requests')}</Txt>
              <AcctCard style={{ paddingVertical: sp(6), gap: 0 }}>
                {shownRequests.map((a, i) => (
                  <Row key={a.id} focus={a.id === appealId} title={t(a.what.charAt(0).toUpperCase() + a.what.slice(1))} state={a.state} dot={isNew(keyOf('appeal', a.id, a.state), a.state)} last={i === shownRequests.length - 1}>
                    <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>{t('Sent {date}', { date: dateText(a.createdAt) })}</Text>
                    {a.proofs?.length ? <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>{a.proofs.length === 1 ? t('1 photo sent as proof') : t('{n} photos sent as proof', { n: a.proofs.length })}</Text> : null}
                    <AppealThread a={a} onSent={appeals.reload} />
                    {a.decision ? <Text style={{ color: c.text, fontSize: 16, lineHeight: 23 }}>{a.decision}</Text> : null}
                  </Row>
                ))}
                {allRequests && appeals.hasMore ? (
                  <View accessibilityRole="progressbar" accessibilityLabel={t('Loading')}>
                    <SkeletonReportRow last />
                  </View>
                ) : null}
              </AcctCard>
              {requests.length > PREVIEW || appeals.hasMore ? <Btn title={allRequests ? t('Show less') : t('See all')} variant="secondary" small onPress={() => setAllRequests((v) => !v)} style={{ alignSelf: 'flex-start' }} /> : null}
            </>
          ) : null}
        </>
      ) : (
        <>
          <Txt variant="muted">{t("Blocking applies across HERE and THERE. Blocked people can't see or contact you, and you won't see them.")}</Txt>
          <ErrorBanner message={blocks.error?.message ?? unblock.error} />
          {blocks.loading && !blocks.data && <Spinner />}
          {!blocks.loading && people.length === 0 && <Empty icon="ban-outline" title={t("You haven't blocked anyone.")} />}
          {people.length > 0 ? (
            <AcctCard style={{ paddingVertical: sp(6), gap: 0 }}>
              {people.map((b, i) => (
                <View key={b.userId} style={{ flexDirection: 'row', alignItems: 'center', gap: sp(10), minHeight: sc(64), borderBottomWidth: i === people.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
                  <Text style={{ flex: 1, color: c.text, fontSize: 16, fontWeight: '500' }}>{b.displayName ?? b.userId}</Text>
                  <Btn title={t('Unblock')} variant="secondary" small disabled={unblock.busy} onPress={async () => (await confirmAsync(t('Unblock {name}?', { name: b.displayName ?? t('this person') }), t("You will see each other's activities again, in HERE and THERE."), t('Unblock'))) && void unblock.run(() => del(`/v1/blocks/${b.userId}`))} />
                </View>
              ))}
            </AcctCard>
          ) : null}
          <PagedTail paged={blocks} rows={1} />
        </>
      )}
    </AcctScreen>
  );
}
