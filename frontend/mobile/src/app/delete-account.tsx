import { View } from 'react-native';
import { Banner, Btn, Card, ErrorBanner, Field, Screen, Txt, useGo } from '@/components/ui';
import { post } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { useAction } from '@/lib/hooks';
import { useState } from 'react';
import { useTheme } from '@/lib/theme';
import { useT } from '@/lib/i18n';

import { sc, sp } from '@/lib/scale';
const WHAT: string[] = [
  'Plans and trips you host are cancelled if they have not finished, the people in them are told, and then they are erased.',
  'You leave the plans and trips you have joined, and your requests are withdrawn.',
  'Your account is erased completely: name, photo, bio, email, phone number, favourites, who you follow and block, your messages and your identity details.',
  'Safety reports you sent or that are about you are erased too. Only a note that an account was deleted is kept, with no personal details.',
  'You can sign up again with the same email later. It will be a brand new account.',
];

/** Delete the account. Asks for the password and the word DELETE; it cannot be undone. */
export default function DeleteAccount() {
  const { logout } = useMe();
  const go = useGo();
  const { t } = useT();
  const { c } = useTheme();
  const [password, setPassword] = useState('');
  const [word, setWord] = useState('');
  const act = useAction();
  const ready = !!password && word === 'DELETE';

  const submit = async () => {
    if (!ready) return;
    const r = await act.run(() => post('/v1/me/delete', { password, confirm: 'DELETE' }));
    if (r) logout(); // the account is gone: back to the welcome page
  };

  return (
    <Screen hasHeader maxWidth={520}>
      <Banner tone="bad">{t('Deleting your account cannot be undone.')}</Banner>
      <Card style={{ padding: sp(14), borderRadius: sc(18), gap: sp(8) }}>
        <Txt variant="h3">{t('What happens')}</Txt>
        {WHAT.map((w) => (
          <View key={w} style={{ flexDirection: 'row', gap: sp(8) }}>
            <Txt variant="small" color={c.muted}>•</Txt>
            <Txt variant="small" style={{ flex: 1 }}>{t(w)}</Txt>
          </View>
        ))}
      </Card>
      <Btn title={t('Download a copy of my data first')} variant="secondary" small onPress={() => go('/my-data')} />
      <ErrorBanner message={act.error} />
      <Field label={t('Your password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" />
      <Field label={t('Type DELETE to confirm')} value={word} onChangeText={setWord} autoCapitalize="characters" autoCorrect={false} hint={t('Capital letters')} onSubmitEditing={submit} />
      <Btn title={t('Delete my account')} variant="danger" onPress={submit} loading={act.busy} disabled={!ready} />
    </Screen>
  );
}
