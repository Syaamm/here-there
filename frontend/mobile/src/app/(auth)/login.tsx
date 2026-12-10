import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, useWindowDimensions, View } from 'react-native';
import { LamisWordmark } from '@/components/LamisWordmark';
import { Text } from '@/components/ScaledText';
import { BREAKPOINTS } from '@/lib/layout';
import { AuthBack, AuthButton, AuthField, AuthHeading, AuthSwitch, type InputHandle } from '@/components/AuthForm';
import { SocialButtons } from '@/components/SocialButtons';
import { Banner, Btn, ErrorBanner, Screen } from '@/components/ui';
import { post } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { useAction } from '@/lib/hooks';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';


import { sc, sp } from '@/lib/scale';
export default function Login() {
  const router = useRouter();
  const { t } = useT();
  const { mode } = useTheme();
  const { reset } = useLocalSearchParams<{ reset?: string }>(); // arriving after a password reset
  const { signIn, notice, clearNotice } = useMe();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const act = useAction();
  const pwRef = useRef<InputHandle>(null);
  const { width: W, height: H } = useWindowDimensions();
  const splitView = W >= BREAKPOINTS.medium && W > H; // a tablet turned sideways: the only case that gets the two-pane look

  // staff accounts with two-step sign-in: after the password, a code from their authenticator app
  const [pass, setPass] = useState<string | null>(null);
  const [code, setCode] = useState('');

  // "You were signed out…" is only news: calm colour, gone after 4 seconds or as soon as typing starts. A suspended account's
  // message stays, since it is something to act on.
  const fades = !!notice && !/suspended/i.test(notice);
  useEffect(() => {
    if (!fades) return;
    const timer = setTimeout(clearNotice, 4000);
    return () => clearTimeout(timer);
  }, [fades, notice, clearNotice]);

  const submit = () =>
    act.run(async () => {
      if (pass) return signIn(await post<{ token: string; refreshToken?: string }>('/v1/auth/mfa/verify', { mfaToken: pass, code: code.trim() }));
      const r = await post<{ token?: string; refreshToken?: string; mfaRequired?: boolean; mfaToken?: string }>('/v1/auth/login', { email: email.trim(), password });
      if (r.mfaRequired && r.mfaToken) {
        setPass(r.mfaToken);
        setPassword('');
        return;
      }
      await signIn({ token: r.token!, refreshToken: r.refreshToken });
    });

  const form = (
    <Screen maxWidth={520} style={splitView ? { justifyContent: 'center' } : undefined}>
      <AuthBack onPress={() => router.back()} />
      <View style={{ marginTop: mode === 'there' ? sp(64) : sp(24) }}>
        <AuthHeading title={t('Welcome back')} subtitle={pass ? t('Enter your 6-digit code or a recovery code.') : t('Join a space where real sparks happen.')} />
      </View>
      {reset ? <Banner tone="ok">{t('Password changed. Log in.')}</Banner> : null}
      <ErrorBanner message={act.error} />
      {!act.error && notice ? <Banner tone={fades ? 'info' : 'bad'}>{notice}</Banner> : null}
      {pass ? (
        <View style={{ gap: sp(18) }}>
          <AuthField label={t('Code')} placeholder={t('6-digit code')} value={code} onChangeText={setCode} autoCapitalize="none" autoComplete="one-time-code" textContentType="oneTimeCode" returnKeyType="go" onSubmitEditing={submit} />
          <AuthButton title={t('Continue')} onPress={submit} loading={act.busy} disabled={code.trim().length < 6} />
          <Btn title={t('Back')} variant="ghost" onPress={() => { setPass(null); setCode(''); act.setError(null); }} />
        </View>
      ) : (
        <View style={{ gap: sp(18) }}>
          <AuthField label={t('Email')} placeholder={t('Enter your email')} value={email} onChangeText={(v) => { setEmail(v); if (fades) clearNotice(); }} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="username" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => pwRef.current?.focus()} />
          <AuthField label={t('Password')} placeholder={t('Enter your password')} value={password} onChangeText={(v) => { setPassword(v); if (fades) clearNotice(); }} secureTextEntry autoComplete="current-password" textContentType="password" returnKeyType="go" inputRef={pwRef} onSubmitEditing={submit} />
          <Btn title={t('Forgot password?')} variant="ghost" small onPress={() => router.push('/forgot-password')} style={{ alignSelf: 'flex-end', marginTop: -sc(10) }} />
          <AuthButton title={t('Log in')} onPress={submit} loading={act.busy} disabled={!email || !password} />
          <SocialButtons />
        </View>
      )}
      {act.error && /suspended/i.test(act.error) ? <Btn title={t('Appeal this suspension')} variant="secondary" onPress={() => router.push('/appeal-suspension')} /> : null}
      <AuthSwitch prompt={t("Don't have an account?")} action={t('Sign up')} onPress={() => router.replace('/register')} />
    </Screen>
  );

  if (!splitView) return form; // phones and tablets held upright: unchanged

  // tablet, sideways: the photo and the name on the left, the same form on the right
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: '42%', height: '100%', backgroundColor: '#112F2B' }}>
        <Image source={require('../../../assets/welcome/lamis.jpg')} resizeMode="cover" accessibilityLabel="" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} />
        <LinearGradient colors={['rgba(17,47,43,0)', 'rgba(17,47,43,0.92)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' }} />
        <View style={{ position: 'absolute', left: 36, right: 36, bottom: 44 }}>
          <View style={{ alignSelf: 'flex-start' }}>
            <LamisWordmark height={Math.round((Math.min(W * 0.2, 300) * 276) / 947)} onDark />
          </View>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '500', marginTop: 8 }}>{t('Be here. Go there.')}</Text>
        </View>
      </View>
      <View style={{ flex: 1 }}>{form}</View>
    </View>
  );
}
