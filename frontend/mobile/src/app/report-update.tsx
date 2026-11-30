import { useLocalSearchParams } from 'expo-router';
import { AcctCard, AcctScreen } from '@/components/AccountParts';
import { ErrorBanner, Spinner, Txt } from '@/components/ui';
import { get } from '@/lib/api';
import { dateText } from '@/lib/format';
import { useLoad, useRefresh } from '@/lib/hooks';
import { useCursorList } from '@/lib/paged';
import { useT } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { sp } from '@/lib/scale';

type Mine = { id: string; category: string; targetType: string; status: string; outcome: string; createdAt: string; decidedAt?: string | null; decision?: string | null };

/** The page a "your report was looked at" alert opens: what you reported, when, where it stands, and what staff decided. */
export default function ReportUpdate() {
  const { t } = useT();
  const { c } = useTheme();
  const { reportId } = useLocalSearchParams<{ reportId?: string }>();
  const mine = useCursorList<Mine>('/v1/me/reports', {}, 'me:reports');
  // the report the alert is about is asked for by its id, so it opens whichever page of the list it is on
  const one = useLoad(() => (reportId ? get<Mine>(`/v1/me/reports/${reportId}`) : Promise.resolve(null)), [reportId], undefined, reportId ? 'me:report' : undefined);
  const { refreshing, onRefresh } = useRefresh(() => Promise.all([mine.reload(), one.reload()]));
  const items = mine.data?.items ?? [];
  const r = (reportId ? (one.data ?? items.find((x) => x.id === reportId)) : items[0]) ?? undefined;
  const lookedUp = reportId ? !one.loading || !!one.data || !!one.error : !!mine.data;
  const word = (s: string) => {
    const w = s.replace(/_/g, ' ');
    return w.charAt(0).toUpperCase() + w.slice(1);
  };
  const decided = r?.status === 'resolved' || r?.status === 'dismissed';

  return (
    <AcctScreen title={t('Your report')} onRefresh={onRefresh} refreshing={refreshing}>
      <ErrorBanner message={reportId && !one.data ? undefined : mine.error?.message} />
      {!r && !lookedUp ? <Spinner /> : null}
      {!r && lookedUp ? (
        <AcctCard style={{ gap: sp(6) }}>
          <Txt variant="h3">{t('Report not found')}</Txt>
          <Txt variant="muted">{t('We could not find this report any more.')}</Txt>
        </AcctCard>
      ) : null}
      {r ? (
        <AcctCard style={{ gap: sp(8) }}>
          <Txt variant="label" color={c.muted}>{t('What you reported')}</Txt>
          <Txt variant="h3">{t(word(r.category))}</Txt>
          <Txt variant="muted">{t('Sent {date}', { date: new Date(r.createdAt).toLocaleDateString() })}</Txt>
          <Txt variant="label" color={c.muted}>{t('Where it stands')}</Txt>
          <Txt style={{ fontSize: 16, lineHeight: 23, fontWeight: '600' }}>{t(r.outcome)}</Txt>
          {decided ? (
            <>
              <Txt variant="label" color={c.muted}>{t('What staff decided')}</Txt>
              <Txt style={{ fontSize: 16, lineHeight: 23 }}>{r.decision?.trim() ? r.decision : t('A moderator looked at it. No further note was written.')}</Txt>
              {r.decidedAt ? <Txt variant="small" color={c.muted}>{t('Decided {date}', { date: dateText(r.decidedAt) })}</Txt> : null}
              <Txt variant="small" color={c.muted}>{t('Thank you for telling us.')}</Txt>
            </>
          ) : null}
        </AcctCard>
      ) : null}
    </AcctScreen>
  );
}
