import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Switch, View } from 'react-native';
import { Text, TextInput } from '@/components/ScaledText';
import { AccountRow, RoundCard } from '@/components/ProfileParts';
import { Empty, ErrorBanner, Screen, Spinner, Txt } from '@/components/ui';
import { get, put } from '@/lib/api';
import { errMsg, useLoad, useRefresh } from '@/lib/hooks';
import { localeTag, useT } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { showToast } from '@/lib/toast';
import { timeText } from '@/lib/format';

import { sc, sp } from '@/lib/scale';
type Group = { key: string; label: string; text: string; push: boolean };
type Quiet = { enabled: boolean; start: string; end: string; timezone: string };
type Settings = { groups: Group[]; important: { label: string; text: string }; quietHours: Quiet; note: string };
type Patch = { groups?: Record<string, boolean>; quietHours?: { enabled: boolean; start?: string; end?: string; timezone?: string } };

const STEP = 15; // minutes per tap on a time
const toMin = (v: string) => {
  const [h, m] = v.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};
const fromMin = (n: number) => {
  const x = ((n % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};
const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

/** "10:00 PM" or "22:00", as the phone shows times. */
const shown = (v: string) => {
  const m = toMin(v);
  const d = new Date(2000, 0, 1, Math.floor(m / 60), m % 60);
  return timeText(d);
};

/** In English times have AM and PM (and an hour from 1 to 12); in Italian they are 24-hour. The same rule as every other time in the app. */
const twelveHour = () => /[AP]M/i.test(shown('13:00'));

/**
 * One time: an hour box, a minutes box and (in 12-hour time) an AM | PM switch, with a minus and a plus either side. Type the hour and
 * the minutes, or tap AM or PM, or use the buttons: a tap moves the time 15 minutes, holding keeps it moving (faster the longer
 * it is held), so getting from 22:00 to 07:00 is one press, not thirty-six taps.
 */
function TimeStep({ label, value, disabled, onChange }: { label: string; value: string; disabled: boolean; onChange: (v: string) => void }) {
  const { c } = useTheme();
  const { t } = useT();
  const twelve = twelveHour();
  const total = toMin(value);
  const h24 = Math.floor(total / 60);
  const mins = total % 60;
  const pm = h24 >= 12;
  const hourShown = twelve ? String(h24 % 12 || 12) : String(h24).padStart(2, '0');
  const minShown = String(mins).padStart(2, '0');
  // while a box is being typed in it shows what is typed; otherwise what the time is
  const [hourDraft, setHourDraft] = useState<string | null>(null);
  const [minDraft, setMinDraft] = useState<string | null>(null);
  const minRef = useRef<{ focus: () => void } | null>(null);

  const bad = () => showToast(twelve ? t('Hours go from 1 to 12, minutes from 00 to 59.') : t('Hours go from 0 to 23, minutes from 00 to 59.'), 'error');
  const finishHour = () => {
    if (hourDraft === null) return;
    const text = hourDraft.trim();
    setHourDraft(null);
    if (!text) return; // nothing typed: it stays
    const n = Number(text);
    if (!/^\d{1,2}$/.test(text)) return bad();
    if (twelve) {
      if (n >= 1 && n <= 12) onChange(fromMin(((n % 12) + (pm ? 12 : 0)) * 60 + mins)); // keeps AM or PM
      else if (n === 0 || (n >= 13 && n <= 23)) onChange(fromMin(n * 60 + mins)); // typed as 24-hour: AM or PM follows
      else bad();
    } else if (n >= 0 && n <= 23) onChange(fromMin(n * 60 + mins));
    else bad();
  };
  const finishMin = () => {
    if (minDraft === null) return;
    const text = minDraft.trim();
    setMinDraft(null);
    if (!text) return;
    const n = Number(text);
    if (!/^\d{1,2}$/.test(text) || n > 59) return bad();
    onChange(fromMin(h24 * 60 + n));
  };
  const setPm = (wantPm: boolean) => {
    if (disabled || wantPm === pm) return;
    onChange(fromMin(total + (wantPm ? 720 : -720)));
  };

  const latest = useRef(value);
  latest.current = value;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  const step = (delta: number) => {
    const next = fromMin(toMin(latest.current) + delta);
    latest.current = next;
    onChange(next);
  };
  // pressed: one step now; held: after a moment it repeats, quicker and quicker (and in hours once it has run for a while)
  const hold = (delta: number) => {
    stop();
    step(delta);
    let n = 0;
    const again = () => {
      n++;
      step(n > 12 ? delta * 4 : delta);
      timer.current = setTimeout(again, n < 4 ? 220 : n < 12 ? 110 : 90);
    };
    timer.current = setTimeout(again, 420);
  };
  // small ghost buttons either side of the time: a tap moves 15 minutes, holding keeps going
  const btn = (name: 'remove' | 'add', delta: number, what: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={what}
      accessibilityHint={t('Hold to keep going')}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPressIn={() => hold(delta)}
      onPressOut={stop}
      style={({ pressed }) => [{ width: sc(34), height: sc(34), borderRadius: sc(17), alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.line }, pressed && { backgroundColor: c.sand }]}
    >
      <Ionicons name={name} size={sc(17)} color={c.forest} />
    </Pressable>
  );
  // the hour and the minutes are plain figures with a hairline under them; the line turns dark while typing
  const field = (focused: boolean) => ({ width: sc(36), paddingVertical: sc(4), paddingHorizontal: 0, color: c.text, fontSize: 20, fontWeight: '600' as const, textAlign: 'center' as const, borderBottomWidth: focused ? 2 : 1, borderBottomColor: focused ? c.forest : c.line });
  const half = (text: string, on: boolean, wantPm: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${text}, ${label}`}
      accessibilityState={{ selected: on, disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={() => setPm(wantPm)}
      style={{ paddingHorizontal: sc(9), paddingVertical: sc(6), borderRadius: sc(8), backgroundColor: on ? c.forest : 'transparent' }}
    >
      <Text style={{ color: on ? '#fff' : c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.3 }}>{text}</Text>
    </Pressable>
  );
  return (
    <View style={{ paddingVertical: sp(12), gap: sp(8), opacity: disabled ? 0.4 : 1 }}>
      <Text style={{ color: c.muted, fontSize: 13, fontWeight: '500' }}>{label}</Text>
      {/* wraps rather than overflows: on a narrow screen or with large text the AM | PM switch drops to a second line */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: sp(8), rowGap: sp(10) }}>
      {btn('remove', -STEP, t('Earlier, {label}', { label }))}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TextInput
          accessibilityLabel={t('Hour, {label}', { label })}
          editable={!disabled}
          value={hourDraft ?? hourShown}
          onChangeText={(x) => setHourDraft(x.replace(/\D/g, '').slice(0, 2))}
          onFocus={() => setHourDraft(hourShown)}
          onBlur={finishHour}
          onSubmitEditing={() => { finishHour(); minRef.current?.focus(); }}
          keyboardType="number-pad"
          returnKeyType="next"
          selectTextOnFocus
          maxLength={2}
          style={field(hourDraft !== null)}
        />
        <Text style={{ color: c.muted, fontSize: 20, fontWeight: '600', paddingHorizontal: sc(2) }}>:</Text>
        <TextInput
          ref={minRef}
          accessibilityLabel={t('Minutes, {label}', { label })}
          editable={!disabled}
          value={minDraft ?? minShown}
          onChangeText={(x) => setMinDraft(x.replace(/\D/g, '').slice(0, 2))}
          onFocus={() => setMinDraft(minShown)}
          onBlur={finishMin}
          onSubmitEditing={finishMin}
          keyboardType="number-pad"
          returnKeyType="done"
          selectTextOnFocus
          maxLength={2}
          style={field(minDraft !== null)}
        />
      </View>
      {twelve ? (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: sc(2) }}>
          {half('AM', !pm, false)}
          {half('PM', pm, true)}
        </View>
      ) : null}
      {btn('add', STEP, t('Later, {label}', { label }))}
      </View>
    </View>
  );
}

const ICONS: Record<string, React.ComponentProps<typeof Ionicons>['name']> = { messages: 'chatbubble-ellipses-outline', requests: 'person-add-outline', reminders: 'alarm-outline', saved: 'bookmark-outline', people: 'people-outline' };

/** Which kinds of alert also arrive as a push on this phone, and quiet hours. Every change is saved at once. */
export default function NotificationSettings() {
  const { t } = useT();
  const { c } = useTheme();
  const load = useLoad(() => get<Settings>('/v1/me/notification-settings'), [], undefined, 'me:notification-settings');
  const { refreshing, onRefresh } = useRefresh(() => load.reload());
  // what is shown: the last answer from the server with the changes still on their way laid over it
  const [local, setLocal] = useState<Settings | null>(null);
  const s = local ?? load.data;

  const save = async (patch: Patch, next: Settings) => {
    const before = s;
    setLocal(next); // answers at once
    try {
      const fresh = await put<Settings>('/v1/me/notification-settings', patch);
      setLocal(fresh);
    } catch (e) {
      setLocal(before ?? null); // put it back
      showToast(errMsg(e), 'error');
    }
  };

  const textOf = (k: string): [string, string] | null => {
    switch (k) {
      case 'messages': return [t('Messages'), t('New messages in your group chats')];
      case 'requests': return [t('Requests'), t('Join requests and answers to yours')];
      case 'reminders': return [t('Reminders'), t('Plans starting soon and changes to them')];
      case 'saved': return [t('Saved plans'), t('When something changes in a plan you saved')];
      case 'people': return [t('People'), t('New followers and friends')];
      default: return null;
    }
  };

  const toggle = (g: Group, on: boolean) => {
    if (!s) return;
    void save({ groups: { [g.key]: on } }, { ...s, groups: s.groups.map((x) => (x.key === g.key ? { ...x, push: on } : x)) });
  };
  // Quiet hours: every tap shows at once; the server is told once the tapping stops (half a second), so quick taps or a held
  // button never lag, and an older answer coming back can never move the time back to an earlier value.
  const [q, setQ] = useState<Quiet | null>(null);
  const qTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (qTimer.current && clearTimeout(qTimer.current)), []);
  const quietNow = q ?? s?.quietHours;
  const quiet = (p: Partial<Quiet>) => {
    if (!s || !quietNow) return;
    const next = { ...quietNow, ...p };
    setQ(next);
    if (qTimer.current) clearTimeout(qTimer.current);
    qTimer.current = setTimeout(async () => {
      try {
        const fresh = await put<Settings>('/v1/me/notification-settings', { quietHours: { enabled: next.enabled, start: next.start, end: next.end, timezone: deviceZone() ?? next.timezone } });
        setLocal(fresh);
        setQ((cur) => (cur && JSON.stringify(cur) === JSON.stringify(next) ? null : cur)); // nothing newer typed meanwhile: the server's copy takes over
      } catch (e) {
        setQ(null);
        showToast(errMsg(e), 'error');
      }
    }, 500);
  };

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <ErrorBanner message={load.error && !s ? load.error.message : null} />
      {load.loading && !s && <Spinner />}
      {!load.loading && !s && load.error ? <Empty title={t('Could not load your settings')} /> : null}
      {s ? (
        <>
          <Txt variant="muted" style={{ paddingHorizontal: 2 }}>{t('Choose which alerts also reach you as a notification on this phone.')}</Txt>
          <RoundCard>
            {s.groups.map((g) => {
              const [label, text] = textOf(g.key) ?? [g.label, g.text];
              return (
                <AccountRow
                  key={g.key}
                  icon={ICONS[g.key] ?? 'notifications-outline'}
                  title={label}
                  subtitle={text}
                  right={<Switch accessibilityLabel={label} accessibilityHint={text} value={g.push} onValueChange={(v) => toggle(g, v)} trackColor={{ true: c.green, false: c.line }} thumbColor={Platform.OS === 'android' && !g.push ? c.muted : '#fff'} ios_backgroundColor={c.line} />}
                />
              );
            })}
            <View accessible accessibilityLabel={`${t('Important alerts')}. ${t('These always reach you')}`}>
              <AccountRow icon="lock-closed-outline" title={t('Important alerts')} subtitle={t('Safety, decisions about you and plan cancellations. These always reach you.')} last />
            </View>
          </RoundCard>

          <RoundCard style={{ gap: sp(6), paddingVertical: sp(14) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: sp(10), minHeight: sc(44) }}>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={{ color: c.text, fontSize: 16, lineHeight: 21, fontWeight: '500' }}>{t('Quiet hours')}</Text>
                <Text numberOfLines={2} style={{ color: c.muted, fontSize: 12, lineHeight: 16 }}>{t('No notifications between these times, except important alerts')}</Text>
              </View>
              <Switch accessibilityLabel={t('Quiet hours')} value={quietNow!.enabled} onValueChange={(v) => quiet({ enabled: v })} trackColor={{ true: c.green, false: c.line }} thumbColor={Platform.OS === 'android' && !quietNow!.enabled ? c.muted : '#fff'} ios_backgroundColor={c.line} />
            </View>
            <View>
              <TimeStep label={t('From')} value={quietNow!.start} disabled={!quietNow!.enabled} onChange={(v) => quiet({ start: v })} />
              <View style={{ height: 1, backgroundColor: c.line }} />
              <TimeStep label={t('Until')} value={quietNow!.end} disabled={!quietNow!.enabled} onChange={(v) => quiet({ end: v })} />
            </View>
          </RoundCard>

          <Txt variant="small" color={c.muted}>{t('Every alert is always kept in your Alerts list. These settings only decide which ones also reach you as a notification.')}</Txt>
        </>
      ) : null}
    </Screen>
  );
}
