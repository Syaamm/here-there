import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { AuthButton } from '@/components/AuthForm';
import { Text } from '@/components/ScaledText';
import { useT } from '@/lib/i18n';
import { sc, sp, sph } from '@/lib/scale';
import { useTheme } from '@/lib/theme';

/**
 * A link or address that leads nowhere in the app (a mistyped web address, an old share link). expo-router shows this
 * instead of its plain "Unmatched Route" page: the app's own colours and type, a clear sentence, and one way back.
 */
export default function NotFound() {
  const { t } = useT();
  const { c } = useTheme();
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: sph(28), gap: sp(14) }}>
      <Text style={{ color: c.muted, fontSize: sc(64), lineHeight: sc(72), fontWeight: '700' }} accessibilityElementsHidden importantForAccessibility="no">404</Text>
      <Text accessibilityRole="header" style={{ color: c.text, fontSize: sc(22), lineHeight: sc(30), fontWeight: '700', textAlign: 'center' }}>{t('Page not found')}</Text>
      <Text style={{ color: c.muted, fontSize: sc(15), lineHeight: sc(22), textAlign: 'center', maxWidth: sc(320) }}>{t('This page does not exist, or the link is old. Nothing is wrong with your account.')}</Text>
      <AuthButton title={t('Go to the home page')} onPress={() => router.replace('/')} style={{ marginTop: sp(10), alignSelf: 'stretch' }} />
    </View>
  );
}
