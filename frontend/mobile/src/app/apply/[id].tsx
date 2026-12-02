import { useLocalSearchParams, useRouter } from 'expo-router';
import { SkeletonDetail } from '@/components/Skeleton';
import { TRIP_PHOTOS, tripStyle } from '@/components/Cards';
import { Hero } from '@/components/Hero';
import { useRef, useState } from 'react';
import { type TextInput, View } from 'react-native';
import { appAlert } from '@/components/AppDialog';
import { PillButton } from '@/components/ActivityParts';
import { Btn, Card, CheckRow, ErrorBanner, Field, Pill, PillRow, Screen, Txt, useGo } from '@/components/ui';
import { get, post, type Trip } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { useVerifyGate } from '@/lib/verifyGate';
import { EXPERIENCE } from '@/lib/constants';
import { dateSpan, money } from '@/lib/format';
import { useAction, useLoad } from '@/lib/hooks';
import { useTheme } from '@/lib/theme';
import { CheckLine } from '@/components/CheckLine';
import { GuidelinesLink } from '@/components/GuidelinesLink';
import { ClashNotice, useClashes } from '@/components/ClashNotice';
import { useT } from '@/lib/i18n';

import { sc, sp } from '@/lib/scale';
/** THERE · Application. Structured so the organizer can decide; no payment, no documents. */
export default function Apply() {
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me } = useMe();
  const gate = useVerifyGate();
  const router = useRouter();
  const { c } = useTheme();
  const go = useGo();
  const { data: trip, loading } = useLoad(() => get<Trip>(`/v1/trips/${id}`), [id], undefined, 'trip');
  const [intro, setIntro] = useState('');
  const [tried, setTried] = useState(false); // Send was tapped with a too short introduction: the box says what is wrong
  const [exp, setExp] = useState('intermediate');
  const [budgetOk, setBudgetOk] = useState(false);
  const [datesOk, setDatesOk] = useState(false);
  const [guidelines, setGuidelines] = useState(false);
  const act = useAction();
  const introRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  // One plan at a time: a trip or activity you are in on these days blocks applying (a trip holds its whole days)
  const clash = useClashes(trip?.dateStart, trip ? new Date(+new Date(trip.dateEnd) + 864e5) : null, trip ? `trip:${trip.id}` : undefined);

  if (loading && !trip) return <Screen hasHeader><SkeletonDetail /></Screen>;
  if (!trip) return <Screen hasHeader><Txt>{t('Trip not found.')}</Txt></Screen>;

  const adult = !!me?.adultConfirmed;
  const verified = gate.verified;
  // Send stays grey until the three boxes are ticked (and the person is 18+ and verified, with nothing clashing); then it
  // turns green. The introduction is not part of that: tapping Send without one simply takes you to its box.
  const ready = budgetOk && datesOk && guidelines && adult && verified && clash.firm.length === 0;
  const introShort = intro.trim().length < 10; // the organizer needs at least 10 characters to know who is asking

  const submit = async () => {
    if (introShort) {
      // the box says what is wrong (below), and the page scrolls to it and opens the keyboard there
      setTried(true);
      introRef.current?.focus();
      return;
    }
    const r = await act.run(() => post(`/v1/trips/${id}/applications`, { intro: intro.trim(), experience: exp, confirmBudget: true, confirmDates: true, confirmGuidelines: true }));
    if (r) appAlert(t('Application sent'), t("The organizer will review it. You'll get a notification with their decision."), [{ text: t('OK'), onPress: () => router.back() }], { cancelable: false });
    else void clash.reload(); // refused because of a clash: show what is in the way
  };

  return (
    <Screen hasHeader>
      {/* the trip's own picture, the same one its page shows (its travel style's photo); the plane only when it has none */}
      <Hero plain rounded height={sc(190)} color={c.accentSoft} icon="airplane-outline" image={tripStyle(trip) ? TRIP_PHOTOS[tripStyle(trip)!] : undefined} />
      <View>
        <Txt variant="h1" style={{ fontSize: 30, lineHeight: 36 }}>{trip.title}</Txt>
        <Txt variant="muted">{dateSpan(trip.dateStart, trip.dateEnd)} · {money(trip.budget.min, trip.budget.currency)}–{money(trip.budget.max, trip.budget.currency)} {t('pp (estimate)')} · {t('{going}/{capacity} going', { going: trip.members, capacity: trip.maxCapacity })}</Txt>
      </View>
      <ErrorBanner message={act.error} />
      <ClashNotice firm={clash.firm} pending={clash.pending} now={clash.now} mode="apply" onChanged={() => void clash.reload()} />
      <Field
        inputRef={introRef}
        label={t('Introduce yourself to the organizer')}
        placeholder={t("Hello! I'd love to join.")}
        multiline
        value={intro}
        onChangeText={setIntro}
        maxLength={1000}
        // while it is too short a small count says how far it is; once Send was tapped it becomes a red message, and goes as soon as it is long enough
        hint={introShort ? t('At least 10 characters ({n}/10)', { n: Math.min(10, intro.trim().length) }) : undefined}
        error={tried && introShort ? t('Please write at least 10 characters, so the organizer knows who is asking.') : null}
      />
      <Txt variant="label">{t('Your travel experience')}</Txt>
      <PillRow fit>
        {EXPERIENCE.map(([v, l]) => (
          <Pill key={v} label={t(l)} active={exp === v} onPress={() => setExp(v)} />
        ))}
      </PillRow>

      <Card style={{ borderRadius: sc(20), paddingVertical: sp(6) }}>
        <Txt variant="h3" style={{ fontSize: 20, paddingTop: sp(8) }}>{t('Before sending')}</Txt>
        <CheckLine ok={adult} text={t('I am at least 18 years old')} />
        <CheckLine ok={verified} text={verified ? t('Identity verified') : t('Identity verification required')} action={!verified ? <Btn title={t('Verify now')} small variant="secondary" onPress={() => go('/verify')} style={{ alignSelf: 'flex-start' }} /> : undefined} />
        <View style={{ paddingVertical: sp(12), borderBottomWidth: 1, borderBottomColor: c.line }}>
          <CheckRow checked={budgetOk} onChange={setBudgetOk}>
            <Txt variant="h3" style={{ color: '#000' }}>{t('My budget is compatible')}</Txt>
            <Txt variant="small">{t('I understand this is an estimate.')}</Txt>
          </CheckRow>
        </View>
        <View style={{ paddingVertical: sp(12), borderBottomWidth: 1, borderBottomColor: c.line }}>
          <CheckRow checked={datesOk} onChange={setDatesOk}>
            <Txt variant="h3" style={{ color: '#000' }}>{t('I can travel within the date window')}</Txt>
            <Txt variant="small">{t('No booking commitment.')}</Txt>
          </CheckRow>
        </View>
        <View style={{ paddingVertical: sp(12) }}>
          <CheckRow checked={guidelines} onChange={setGuidelines}>
            <Txt variant="h3" style={{ color: '#000' }}>{t('I agree to the')} <GuidelinesLink /></Txt>
          </CheckRow>
        </View>
      </Card>

      {/* the same button as Request to join: grey until ready, then the dark green; no list of what is missing and no fine print under it */}
      <PillButton title={t('Send application')} onPress={() => void submit()} loading={act.busy} disabled={!ready} />
    </Screen>
  );
}
