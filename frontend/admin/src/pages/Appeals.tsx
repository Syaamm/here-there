import { useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HubContext } from './reportsHubContext';
import { can, get, mayDo, post, type Session } from '../api';
import { askText, cap, Avatar, Chip, Empty, ErrorBanner, fmt, Icon, Loading, PageBar, ProofImages, Segmented, setUrlParam, urlParam, useAction, useLoad, usePaneHistory, type Tone } from '../ui';

type Appeal = {
  id: string;
  kind: 'verification' | 'suspension' | 'removal' | 'report' | 'warning' | 'message';
  what: string;
  state: 'open' | 'upheld' | 'rejected';
  message: string;
  decision: string | null;
  createdAt: string;
  decidedAt: string | null;
  proofs?: string[];
  reportId?: string | null;
  thread?: { id: string; fromStaff: boolean; body: string; createdAt: string }[];
  user: { id: string; email: string; displayName: string | null; state: string; eligibility: string };
  target: {
    reason?: string | null;
    method?: string | null;
    type?: string | null;
    title?: string | null;
    suspendedUntil?: string | null;
    reportCategory?: string;
    reportAbout?: string;
    decidedWith?: string | null;
    reportDetails?: string | null;
    reportStatus?: string;
    reportVoided?: boolean;
    reportedAt?: string;
    reportDecidedAt?: string | null;
    warning?: string;
    at?: string;
    message?: string;
    removedBecause?: string | null;
  } | null;
};
type View = 'open' | 'upheld' | 'rejected';
const TONE: Record<string, Tone> = { open: 'line', upheld: 'ok', rejected: 'plain' };
const STATE: Record<string, string> = { open: 'Waiting', upheld: 'Accepted', rejected: 'Rejected' };
const KIND: Record<string, string> = {
  verification: 'ID check was rejected',
  suspension: 'Account was suspended',
  removal: 'Their plan was removed',
  report: 'A report about them was acted on',
  warning: 'They were sent a warning',
  message: 'Their message was hidden',
};
const REPORT_STATUS: Record<string, string> = { open: 'Waiting', in_review: 'Waiting', resolved: 'Action taken', dismissed: 'No action needed' };
const plain = (v?: string | null) => (v ?? '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** What the appeal is about, as short labelled lines. */
function lines(a: Appeal): [string, string][] {
  const t = a.target;
  if (!t) return [];
  const out: [string, string | null | undefined][] = [];
  if (a.kind === 'suspension') out.push(['Suspended', t.suspendedUntil ? `until ${fmt(t.suspendedUntil)}` : 'with no end date']);
  if (a.kind === 'verification') out.push(['Why the ID check failed', t.reason], ['How they were checked', t.method ? plain(t.method) : null]);
  if (a.kind === 'removal') out.push(['Plan removed', [t.type ? plain(t.type) : '', t.title].filter(Boolean).join(': ')]);
  if (a.kind === 'warning') out.push(['Warning they got', t.warning], ['Sent', t.at ? fmt(t.at) : null]);
  if (a.kind === 'message') out.push(['Their message', t.message ? `“${t.message}”` : null], ['Why it was hidden', t.removedBecause]);
  if (a.kind === 'report') {
    out.push(['Report was about', t.reportCategory ? plain(t.reportCategory) : null], ['What the reporter wrote', t.reportDetails], ['Report filed', t.reportedAt ? fmt(t.reportedAt) : null], ['Report outcome', t.reportStatus ? (REPORT_STATUS[t.reportStatus] ?? t.reportStatus) + (t.reportVoided ? ' (voided)' : '') : null], ['Reason given by staff', t.decidedWith]);
  }
  return out.filter((x): x is [string, string] => !!x[1]);
}

export function AppealsPage({ me, openUser }: { me: Session; openUser?: (id: string, from?: string) => void }) {
  const [view, setView] = useState<View>(() => (['open', 'upheld', 'rejected'].includes(urlParam('astate') ?? '') ? (urlParam('astate') as View) : 'open'));
  const want = useRef<string | null>(urlParam('appeal')); // opened from a report's "View appeal"
  // the search words and the filter row's place come from ReportsHub (the search bar is shared with the Reports tab)
  const { term, slot } = useContext(HubContext);
  const [pageNo, setPageNo] = useState(1);
  const [sel, setSel] = useState<string | null>(null);
  const [pane, setPane] = useState<'list' | 'detail'>('list');
  usePaneHistory(pane, setPane, true, () => setSel(null)); // the phone's Back returns to the list
  useEffect(() => {
    setPageNo(1);
    setSel(want.current);
    setPane(want.current ? 'detail' : 'list');
    if (want.current) (setUrlParam('appeal', null), setUrlParam('astate', null));
    want.current = null;
  }, [view, term]);
  const first = useLoad(() => get<{ items: Appeal[]; page?: number; pages?: number; total?: number }>(`/v1/admin/appeals?page=${pageNo}&limit=20&state=${view}${term ? `&q=${encodeURIComponent(term)}` : ''}`), [view, pageNo, term], 6000);
  const act = useAction(first.reload);
  const items = first.data?.items ?? [];
  const selected = items.find((a) => a.id === sel) ?? items[0] ?? null;
  // the appeal on screen was just decided and left this list: back to the list
  useEffect(() => {
    if (pane === 'detail' && first.data && sel && !items.some((a) => a.id === sel)) {
      setPane('list');
      setSel(null);
    }
  }, [pane, first.data, sel, items]);

  const decide = async (a: Appeal, decision: 'uphold' | 'reject') => {
    const note = await askText(decision === 'uphold' ? 'Accept appeal' : 'Reject appeal', { label: 'Note (shown to the person)', confirm: decision === 'uphold' ? 'Accept' : 'Reject' });
    if (note) act.run(() => post(`/v1/admin/appeals/${a.id}/decision`, { decision, note }));
  };
  const canDecide = (a: Appeal) => (a.kind === 'verification' ? can.trust(me.role) : can.moderate(me.role) && mayDo(me, 'decide_appeals'));

  return (
    <>
      {slot &&
        createPortal(
        <Segmented
          label="Appeals"
          value={view}
          onChange={setView}
          options={[
            { id: 'open', label: 'Waiting' },
            { id: 'upheld', label: 'Accepted' },
            { id: 'rejected', label: 'Rejected' },
          ]}
        />,
        slot,
      )}
      <ErrorBanner message={first.error ?? act.error} onRetry={first.reload} />
      {first.loading && !first.data && <Loading rows={5} />}
      {first.data && items.length === 0 && <Empty>{term ? `No appeals match “${term}”.` : 'No appeals.'}</Empty>}
      {items.length > 0 && (
        <div className="split" data-pane={pane}>
          <section className="split-list" aria-label="Appeals">
            <div className="list-scroll">
              <ul className="items">
                {items.map((a) => {
                  const name = a.user.displayName ?? a.user.email;
                  return (
                    <li key={a.id}>
                      <button className={a.id === selected?.id ? 'list-item active' : 'list-item'} aria-current={a.id === selected?.id} onClick={() => (setSel(a.id), setPane('detail'))}>
                        <span className="body">
                          <span className="title">{name}</span>
                          <span className="meta">
                            {KIND[a.kind] ?? a.what} · {fmt(a.createdAt)}
                          </span>
                        </span>
                        <span className="aside">
                          <Chip value={STATE[a.state] ?? a.state} tone={TONE[a.state] ?? 'plain'} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <PageBar page={first.data?.page ?? 1} pages={first.data?.pages ?? 1} total={first.data?.total ?? items.length} noun={['appeal', 'appeals']} onPage={setPageNo} busy={first.loading} />
          </section>
          <section className="split-detail" aria-label="Appeal">
            {/* small screens only (responsive.css): back to the list of appeals */}
            <button className="btn small split-back" onClick={() => (setPane('list'), setSel(null))}>
              <Icon name="back" />
              All appeals
            </button>
            {selected && (
              <div className="detail-scroll" key={selected.id}>
                <div className="stack" style={{ gap: 8 }}>
                  <div className="row wrap">
                    <Chip value={STATE[selected.state] ?? selected.state} tone={TONE[selected.state] ?? 'plain'} />
                    <Chip value={KIND[selected.kind] ?? selected.what} tone="plain" />
                  </div>
                  <div className="person">
                    <Avatar name={selected.user.displayName ?? selected.user.email} />
                    <span style={{ minWidth: 0 }}>
                      <button className="link" onClick={() => openUser?.(selected.user.id, 'appeals')}>
                        {selected.user.displayName ?? selected.user.email}
                      </button>
                      <span className="sub" style={{ display: 'block' }}>
                        {selected.user.email} · account {selected.user.state}
                      </span>
                    </span>
                  </div>
                  <p className="small muted">
                    Sent {fmt(selected.createdAt)}
                    {selected.decidedAt ? ` · decided ${fmt(selected.decidedAt)}` : ''}
                  </p>
                </div>

                <div className="box">
                  <span className="label">What they say</span>
                  <p className="quote">{cap(selected.message)}</p>
                  <ProofImages ids={selected.proofs} />
                </div>

                {lines(selected).length > 0 && (
                  <div className="box">
                    <span className="label">What happened before</span>
                    <dl className="facts" style={{ marginTop: 8 }}>
                      {lines(selected).map(([k, v]) => (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{cap(v)}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {selected.decision && (
                  <div className="box">
                    <span className="label">Our decision</span>
                    <p>{cap(selected.decision)}</p>
                  </div>
                )}

                {selected.reportId && (
                  <div className="box">
                    <span className="label">The report</span>
                    <p className="small">
                      {selected.state === 'upheld'
                        ? 'Accepted, so the report was voided: it stays under Action taken, marked ✓ Completed. The warning and any hidden message were undone, and nothing counts against their reliability.'
                        : selected.state === 'open'
                          ? 'If you accept this appeal, the report is voided automatically (it stays under Action taken, marked ✓ Completed, and nothing counts against their reliability).'
                          : 'The decision on the report stands.'}
                    </p>
                    <div className="actions-bar" style={{ marginTop: 8 }}>
                      <button className="btn" onClick={() => window.dispatchEvent(new CustomEvent('ht-open-report', { detail: { id: selected.reportId, status: 'resolved' } }))}>
                        Open the report
                      </button>
                    </div>
                  </div>
                )}

                {selected.state === 'open' && canDecide(selected) && (
                  <div className="detail-foot detail-decide">
                    <button className="btn primary" onClick={() => decide(selected, 'uphold')} disabled={act.busy}>
                      Accept appeal
                    </button>
                    <button className="btn" onClick={() => decide(selected, 'reject')} disabled={act.busy}>
                      Reject appeal
                    </button>
                  </div>
                )}
                {selected.state === 'open' && !canDecide(selected) && <Chip value="Only an admin can decide" tone="line" />}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
