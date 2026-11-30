import Ionicons from '@expo/vector-icons/Ionicons';
import { useGuestSignUp } from '@/lib/guestSignUp';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform, Pressable, View } from 'react-native';
import { AuthButton } from '@/components/AuthForm';
import { AccountRow, GroupLabel, PillChoice, RoundCard } from '@/components/ProfileParts';
import { Text } from '@/components/ScaledText';
import { Avatar, Btn, ErrorBanner, Row, Screen, useGo } from '@/components/ui';
import { post } from '@/lib/api';
import { openLegal } from '@/lib/legal';
import { useMe } from '@/lib/auth';
import { useVerifyGate } from '@/lib/verifyGate';
import { confirmAsync } from '@/lib/confirm';
import { useAction } from '@/lib/hooks';
import { tap } from '@/lib/haptics';
import { LANGS, useLang, useT } from '@/lib/i18n';
import { useCoach } from '@/lib/coach';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { enablePush, pushState, testPush, type PushState } from '@/lib/push';
import { TEXT_SIZES, sc, useTextSize, sp, sph } from '@/lib/scale';
import { BTN } from '@/lib/buttons';
import { useTheme } from '@/lib/theme';
import { useReportsBadge } from '@/lib/reportsSeen';

/** Everything about the app itself, in one place: account, notifications, language, text size, safety and privacy, sign out. */
export default function Settings() {
  const { me, logout } = useMe();
  const { c } = useTheme();
  const go = useGo();
  const { requestTour } = useCoach();
  const [push, setPush] = useState<PushState>('unsupported');
  const [testing, setTesting] = useState(false);
  const act = useAction();
  const { size, setSize } = useTextSize();
  const { lang, setLang } = useLang();
  const { t } = useT();
  useEffect(() => {
    void pushState().then(setPush);
  }, []);

  const v = me?.eligibility;
  const verification = v === 'verified' ? t('Verified adult') : v === 'pending' ? t('Check in review') : v === 'rejected' ? t('Not approved, you can try again') : v === 'expired' || v === 'reverification_required' ? t('Verify again to keep joining and chatting') : t('Identity not verified');
  const guest = me?.role === 'guest';
  const gate = useVerifyGate();
  const newReports = useReportsBadge(); // something new on Reports & Blocked: a red dot on its row

  const signOutEverywhere = async () => {
    if (!(await confirmAsync(t('Sign out of every device?'), t('Every phone and browser signed in to your account is signed out now, this one too. Use it if a phone is lost or you think someone else got in.'), t('Sign out everywhere'), true))) return;
    const done = await act.run(() => post('/v1/me/sessions/logout-all'));
    if (done) void logout(''); // nothing is said afterwards: the person chose this
  };

  const signUp = useGuestSignUp();
  const signOut = async () => {
    if (await confirmAsync(t('Sign out?'), t('You can sign back in any time. Your plans and chats stay as they are.'), t('Sign out'), true)) void logout();
  };

  // the account rows, in the order of the design; the last one drops its hairline
  const rows: { key: string; icon: React.ComponentProps<typeof Ionicons>['name']; title: string; subtitle?: string; to: string }[] = [
    // a guest ("Explore") has no account to verify
    ...(!guest ? [{ key: 'verify', icon: 'shield-checkmark-outline' as const, title: t('Identity verification'), subtitle: verification, to: '/verify' }] : []),
    ...(!me?.emailVerified && !guest ? [{ key: 'confirm', icon: 'mail-outline' as const, title: t('Confirm your email'), to: '/onboarding' }] : []),
    ...(!guest
      ? [
          { key: 'email', icon: 'mail-outline' as const, title: t('Change email address'), to: '/change-email' },
          { key: 'reports', icon: 'clipboard-outline' as const, title: t('Reports & Blocked'), to: '/reports-blocked' },
          { key: 'password', icon: 'key-outline' as const, title: t('Change password'), to: '/change-password' },
          { key: 'data', icon: 'download-outline' as const, title: t('Your data'), to: '/my-data' },
        ]
      : []),
  ];

  return (
    <Screen>
      <ErrorBanner message={act.error} />

      <GroupLabel>{t('Account')}</GroupLabel>
      <Pressable accessibilityRole="button" accessibilityLabel={guest ? gate.title('edit') : t('Edit profile')} onPress={() => (guest ? void gate.ask('edit') : go('/edit-profile'))} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
        <RoundCard style={{ flexDirection: 'row', alignItems: 'center', gap: sp(14), paddingVertical: sp(20) }}>
          <Avatar name={me?.profile?.displayName} uri={me?.profile?.photoUrl} size={46} />
          <View style={{ flex: 1, gap: sp(4) }}>
            <Text numberOfLines={1} style={{ color: c.text, fontSize: 16, lineHeight: 21, fontWeight: '500' }}>
              {me?.profile?.displayName}
              {v === 'verified' ? <Text style={{ color: '#2F80ED' }}>{'  '}<MaterialCommunityIcons name="check-decagram" size={sc(17)} color="#2F80ED" /></Text> : null}
            </Text>
            <Text numberOfLines={2} style={{ color: c.muted, fontSize: 12, lineHeight: 16 }}>{`${me?.profile?.homeCity ?? t('No city set')} · ${verification}`}</Text>
          </View>
          {guest ? <Ionicons name="alert-circle" size={sc(24)} color="#D4930F" /> : <Ionicons name="create-outline" size={sc(22)} color={c.text} />}
        </RoundCard>
      </Pressable>

      {/* a guest ("Explore") has no account to secure: the whole section is left out */}
      {rows.length > 0 ? (
        <>
          <GroupLabel>{t('Account & Security')}</GroupLabel>
          <RoundCard>
            {rows.map((r, i) => (
              <AccountRow key={r.key} icon={r.icon} title={r.title} subtitle={r.subtitle} dot={r.key === 'reports' && newReports > 0} onPress={() => go(r.to)} last={i === rows.length - 1} />
            ))}
          </RoundCard>
        </>
      ) : null}

      <GroupLabel>{t('Notifications')}</GroupLabel>
      <RoundCard>
        <AccountRow icon="options-outline" title={t('Notification preferences')} subtitle={t('Choose alerts and quiet hours')} onPress={() => go('/notification-settings')} />
        <AccountRow
          icon="notifications-outline"
          title={t('Alerts on this device')}
          subtitle={push === 'granted' ? t('On · Open phone settings') : push === 'denied' ? t('Blocked · Open phone settings to allow') : push === 'unsupported' ? t('Not available here') : t('Off')}
          last={Platform.OS === 'web'}
          // tapping the row opens this app's notification settings on the phone (sound, banners, lock screen, or allowing them again)
          onPress={push === 'unsupported' || Platform.OS === 'web' ? undefined : () => void Linking.openSettings()}
          right={
            push === 'default' ? (
              <Btn title={t('Turn on')} small onPress={() => void enablePush().then(setPush)} />
            ) : push === 'unsupported' ? undefined : (
              <Row style={{ gap: sp(6), alignItems: 'center' }}>
                {push === 'granted' ? <Ionicons name="checkmark-circle" size={sc(22)} color={c.green} /> : null}
                <Ionicons name="open-outline" size={sc(18)} color={c.muted} />
              </Row>
            )
          }
        />
        {Platform.OS === 'web' ? null : (
          <AccountRow
            icon="paper-plane-outline"
            title={t('Send a test push')}
            subtitle={testing ? t('Sending…') : t('Checks this phone and the server step by step')}
            last
            onPress={testing ? undefined : () => {
              setTesting(true);
              void testPush()
                .then((report) => Alert.alert(t('Test push'), report))
                .finally(() => setTesting(false));
            }}
          />
        )}
      </RoundCard>

      <GroupLabel>{t('Language')}</GroupLabel>
      <PillChoice options={LANGS as unknown as [string, string][]} value={lang as string} onChange={(x) => setLang(x as typeof lang)} label={t('Language')} />

      <GroupLabel>{t('Text size')}</GroupLabel>
      <PillChoice options={TEXT_SIZES.map(([k, l]) => [k, t(l)] as [string, string])} value={size as string} onChange={(x) => setSize(x as typeof size)} label={t('Text size')} labelFor={(l) => t('{label} text', { label: l })} />

      <GroupLabel>{t('Help')}</GroupLabel>
      <RoundCard>
        <AccountRow icon="help-circle-outline" title={t('How it works')} subtitle={t('Plans, friends, attendance and your reliability level')} onPress={() => go('/how-it-works')} />
        <AccountRow icon="play-circle-outline" title={t('Show the tour again')} subtitle={t('A quick walk through the main screens')} onPress={() => { requestTour(); void AsyncStorage.multiRemove(['ht_map_hint_here', 'ht_map_hint_here_off', 'ht_map_hint_there', 'ht_map_hint_there_off', 'ht_cue_chat', 'ht_cue_steps_here', 'ht_cue_steps_there']).catch(() => undefined); go('/'); }} last />
      </RoundCard>

      <GroupLabel>{t('Safety & privacy')}</GroupLabel>
      <RoundCard>
        <AccountRow icon="lock-closed-outline" title={t('Safety & privacy')} onPress={() => go('/safety')} />
        <AccountRow icon="eye-off-outline" title={t('What others can see')} subtitle={t('Only your name, photo, city and badge')} last />
      </RoundCard>

      <GroupLabel>{t('About')}</GroupLabel>
      <RoundCard>
        <AccountRow icon="document-text-outline" title={t('Terms and conditions')} onPress={() => openLegal('terms-and-conditions')} />
        <AccountRow icon="shield-checkmark-outline" title={t('Privacy policy')} onPress={() => openLegal('privacy-policy')} />
        <AccountRow icon="information-circle-outline" title="Lamis" subtitle={t('Version {v}', { v: Constants.expoConfig?.version ?? '0.1.0' })} last />
      </RoundCard>

      {/* a white button with the sign-out icon and the words in red; a guest sees Sign up instead (there is nothing to sign out of) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={guest ? t('Sign up') : t('Sign out')}
        onPress={() => (tap('Medium'), guest ? signUp() : void signOut())}
        style={({ pressed }) => [{ minHeight: sc(BTN.large), borderRadius: BTN.radiusLarge, backgroundColor: guest ? c.forest : '#FFFFFF', borderWidth: 1, borderColor: guest ? c.forest : 'rgba(0,0,0,0.09)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: sp(8), paddingHorizontal: sph(20) }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
      >
        <Ionicons name={guest ? 'person-add-outline' : 'log-out-outline'} size={sc(20)} color={guest ? '#fff' : c.danger} />
        <Text style={{ color: guest ? '#fff' : c.danger, ...BTN.text }}>{guest ? t('Sign up') : t('Sign out')}</Text>
      </Pressable>
      {!guest ? <Btn title={t('Sign out of every device')} variant="ghost" onPress={() => void signOutEverywhere()} /> : null}
    </Screen>
  );
}
