import { useEffect, useMemo, useState } from 'react';
import type { Session } from '../api';
import { FilterBar, Page, Search, setUrlParam, urlParam } from '../ui';
import { AppealsPage } from './Appeals';
import { ReportsPage } from './Reports';
import { HubContext } from './reportsHubContext';

/**
 * The Reports section's two tabs, Reports and Appeals, share one top: the heading (from the frame), the search bar and the row of
 * filters. Switching tabs swaps only what is below them: each tab sends its own filters into the row (a portal into `slot`) and
 * reads the search words from here, so the search bar is never redrawn and keeps what was typed.
 * (Attendance is its own page in the menu.)
 */
export function ReportsHub({ tab, me, openUser, focusId, onClearFocus }: { tab: 'reports' | 'appeals'; me: Session; openUser?: (id: string, from?: string) => void; focusId?: string | null; onClearFocus?: () => void }) {
  // opened from a person's profile ("Reports against"): searched for them. The address carries it once; it is read here and cleared.
  const [q, setQ] = useState(() => urlParam('q') ?? '');
  const [term, setTerm] = useState(() => (urlParam('q') ?? '').trim());
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setUrlParam('q', null);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);
  const value = useMemo(() => ({ term, slot }), [term, slot]);
  const showBar = tab === 'appeals' || !focusId; // one report opened from the audit log has no search
  return (
    <Page fill title="Reports">
      {showBar && (
        <FilterBar
          search={
            <div style={{ maxWidth: 360 }}>
              <Search
                label={tab === 'appeals' ? 'Search appeals by person' : 'Search reports by person'}
                onEnter={() => setTerm(q.trim())}
                placeholder="Search by name or email"
                value={q}
                onChange={setQ}
              />
            </div>
          }
        >
          <div ref={setSlot} style={{ display: 'contents' }} />
        </FilterBar>
      )}
      <HubContext.Provider value={value}>
        {tab === 'appeals' ? <AppealsPage me={me} openUser={openUser} /> : <ReportsPage me={me} openUser={openUser} focusId={focusId} onClearFocus={onClearFocus} />}
      </HubContext.Provider>
    </Page>
  );
}
