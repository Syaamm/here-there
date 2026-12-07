import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { api, getRefreshToken, loadSession, roleLabel, saveSession, setRefreshToken, setToken, setUnauthorizedHandler, STAFF, type Permission, type Role, type Session } from './api';
import { AuditPage } from './pages/Audit';
import { ContentPage } from './pages/Content';
import { NoShowsPage } from './pages/NoShows';
import { ReportsHub } from './pages/ReportsHub';
import { OverviewPage } from './pages/Overview';
import { ChoosePassword } from './pages/ChoosePassword';
import { SecurityPage } from './pages/Security';
import { SettingsHome } from './pages/SettingsHome';
import { IntegrationsPage } from './pages/Integrations';
import { StaffPage } from './pages/Staff';
import { UsersPage } from './pages/Users';
import { VerificationsPage } from './pages/Verifications';
import { AuthShell } from './AuthShell';
import lamisLogo from './assets/lamis-logo-light.svg';
import lamisMark from './assets/lamis-mark-light.svg';
import { Avatar, Chip, clearLoadCache, DialogHost, errMsg, ErrorBanner, urlParam, Icon, Loading, setUrlParam, PageFrame, PageMeta, PopMenu, Tabs, useLoad, type IconName } from './ui';

// ---------------------------------------------------------------- sections and their tabs
type SectionId = 'dashboard' | 'reports' | 'verification' | 'users' | 'content' | 'attendance' | 'team' | 'settings' | 'audit';
type Tab = { id: string; label: string; admin?: boolean; perm?: Permission };
/** `perm`: the permission that opens it; a list means any one of them (Reports opens for Reports or for Content, because Attendance goes with Content). */
type Section = { id: SectionId; label: string; icon: IconName; group: string; tabs?: Tab[]; admin?: boolean; perm?: Permission | Permission[] };

const SECTIONS: Section[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'overview', group: 'Decide' },
  { id: 'reports', label: 'Reports', icon: 'flag', group: 'Decide', perm: 'reports', tabs: [{ id: 'reports', label: 'Reports' }, { id: 'appeals', label: 'Appeals' }] },
  { id: 'verification', label: 'Verification', icon: 'shield', group: 'Decide', perm: 'verification' },
  { id: 'users', label: 'Users', icon: 'users', group: 'Community', perm: 'users' },
  { id: 'content', label: 'Content', icon: 'layers', group: 'Community', perm: 'content' },
  // Attendance has its own place in the menu and goes with the Content permission: staff who may open Content may also see who did not come
  { id: 'attendance', label: 'Attendance', icon: 'check', group: 'Community', perm: 'content' },
  { id: 'team', label: 'Staff', icon: 'userPlus', group: 'Team', admin: true },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'Setup', tabs: [{ id: 'overview', label: 'Overview' }, { id: 'security', label: 'Two-step sign-in' }, { id: 'integrations', label: 'Integrations', admin: true }] },
  { id: 'audit', label: 'Audit log', icon: 'clock', group: 'Setup', admin: true },
];

/** What this account may open: an admin everything; staff only the parts an admin allowed. */
const allowed = (role: Role, perms: Permission[]) => {
  const ok = (x: { admin?: boolean; perm?: Permission | Permission[] }) => {
    const need = ([] as Permission[]).concat(x.perm ?? []);
    return role === 'admin' || (!x.admin && (need.length === 0 || need.some((p) => perms.includes(p))));
  };
  return SECTIONS.filter(ok)
    .map((s) => ({ ...s, tabs: s.tabs?.filter(ok) }))
    .filter((s) => !s.tabs || s.tabs.length > 0);
};

/**
 * Where the console lives: `/admin/` (vite.config's base) on the main domain, or `/` on a console-only subdomain such as
 * admin.getlamis.com, where nginx passes clean addresses to the console (deployment/nginx-getlamis.conf).
 * A page's address is that plus `section/tab`, e.g. `/admin/reports/appeals` or `/reports/appeals`.
 */
const BASE = typeof window !== 'undefined' && !window.location.pathname.startsWith(import.meta.env.BASE_URL) ? '/' : import.meta.env.BASE_URL;
// A section's first tab is its default (an address with no tab opens it), so its address is just `/admin/reports`, not `/admin/reports/reports`.
const pagePath = (section: string, tab = '') => {
  const first = SECTIONS.find((s) => s.id === section)?.tabs?.[0]?.id;
  return `${BASE}${section}${tab && tab !== first ? '/' + tab : ''}`;
};
// An old bookmark or link in the earlier style (`/admin/#/reports/appeals?status=resolved`) is turned into the clean address,
// without reloading, so existing links keep working (on opening the console, and if such an address is typed while it is open).
const fixOldAddress = () => {
  if (!window.location.hash.startsWith('#/')) return;
  try {
    window.history.replaceState(null, '', BASE + window.location.hash.slice(2));
  } catch {
    /* history unavailable */
  }
};
if (typeof window !== 'undefined') fixOldAddress();
/** `/admin/reports/appeals` -> section and tab, so Back and Forward move between pages. */
const readRoute = () => {
  const rest = window.location.pathname.startsWith(BASE) ? window.location.pathname.slice(BASE.length) : '';
  const [s, t] = rest.split('/').filter(Boolean);
  if (s === 'reports' && t === 'noshows') return { section: 'attendance' as SectionId, tab: '' }; // Attendance used to be a tab of Reports
  return { section: (s || 'dashboard') as SectionId, tab: t || '' };
};

type MfaStatus = { enabled: boolean; required: boolean; passwordChangeRequired: boolean; setupNeeded: boolean; canSkip: boolean; recoveryCodesLeft: number };
type Boot = { scope: { permissions?: Permission[] }; mfa: MfaStatus };
/**
 * What the console last learned about this account (its permissions and two-step status), kept in this browser so a
 * page reload opens the console at once instead of a loading screen; the server is asked again straight away and its answer
 * wins. Only a plain, finished state is kept (no password change or two-step setup pending). It only shapes the menu: the
 * server checks every request itself.
 */
const BOOT_PREFIX = 'ht_admin_boot:';
const readBoot = (email: string): Boot | null => {
  try {
    return JSON.parse(localStorage.getItem(BOOT_PREFIX + email) ?? 'null') as Boot | null;
  } catch {
    return null;
  }
};
const writeBoot = (email: string, boot: Boot | null) => {
  try {
    if (boot) localStorage.setItem(BOOT_PREFIX + email, JSON.stringify(boot));
    else localStorage.removeItem(BOOT_PREFIX + email);
  } catch {
    /* storage unavailable: the console simply loads as before */
  }
};

export default function App() {
  const [session, setSession] = useState<Session | null>(loadSession);
  const [loc, setLoc] = useState(readRoute);
  // one report or person opened from another page (the audit log, a report's "open person"): kept in the address as
  // `?focus=<id>`, so a page reload shows the same one again
  const [reportId, setReportIdRaw] = useState<string | null>(() => (readRoute().section === 'reports' ? urlParam('focus') : null));
  const [userId, setUserIdRaw] = useState<string | null>(() => (readRoute().section === 'users' ? urlParam('focus') : null));
  const setReportId = (id: string | null) => (setReportIdRaw(id), setUrlParam('focus', id));
  const setUserId = (id: string | null) => (setUserIdRaw(id), setUrlParam('focus', id));

  const go = (section: SectionId, tab = '', replace = false) => {
    try {
      window.history[replace ? 'replaceState' : 'pushState'](null, '', pagePath(section, tab));
    } catch {
      /* history unavailable: the page still changes */
    }
    // The page changes at once, with no browser view transition: that one laid a picture of the window over the sidebar, and the sidebar
    // could not be clicked until the new page had finished loading. The page's own fade-in is plain CSS (motion.css, mo-page-soft).
    setLoc({ section, tab });
  };
  useEffect(() => {
    const onBack = () => (fixOldAddress(), setLoc(readRoute()));
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  const logout = () => {
    if (session) writeBoot(session.email, null);
    clearLoadCache(); // nothing this person saw is kept for the next one
    if (getRefreshToken()) void api('POST', '/v1/auth/logout', { refreshToken: getRefreshToken() }).catch(() => undefined);
    setToken(null);
    setRefreshToken(null);
    saveSession(null);
    setSession(null);
    try {
      window.history.replaceState(null, '', pagePath('dashboard')); // the next sign-in starts at the dashboard, not at the page left
    } catch {
      /* history unavailable */
    }
    setLoc({ section: 'dashboard', tab: '' });
  };
  // braces on purpose: setUnauthorizedHandler returns the function it was given, and React would run that return value as the
  // effect's cleanup, which signs the person out on every reload while the dev server (StrictMode) is running
  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, []);

  // badges: how many are still waiting for a decision (reports, appeals, attendance). A number only goes down when someone decides one:
  // opening a page does not clear it.
  const [waiting, setWaiting] = useState<{ reports: number; appeals: number; attendance: number; verification: number } | null>(null);
  useEffect(() => {
    if (!session) return;
    let live = true;
    const total = (path: string) => api<{ total?: number }>('GET', path).then((r) => r.total ?? 0, () => 0);
    const load = () =>
      Promise.all([
        api<{ total?: number }>('GET', '/v1/admin/reports/waiting').then((r) => r.total ?? 0, () => 0),
        total('/v1/admin/appeals?state=open&page=1&limit=1'),
        // the people waiting for a decision on the Verification page's Waiting tab
        total('/v1/admin/verifications?status=pending&page=1&pageSize=1'),
        Promise.all([total('/v1/admin/no-shows?state=marked&page=1&limit=1'), total('/v1/admin/no-shows?state=disputed&page=1&limit=1'), total('/v1/admin/reports?status=waiting&category=host_no_show&page=1&limit=1')]).then(([a, b, c]) => a + b + c),
      ]).then(([reports, appeals, verification, attendance]) => live && setWaiting({ reports, appeals, attendance, verification }));
    load();
    const t = setInterval(() => !document.hidden && load(), 6000);
    const back = () => !document.hidden && load();
    document.addEventListener('visibilitychange', back);
    window.addEventListener('ht-queues-changed', load);
    return () => {
      live = false;
      clearInterval(t);
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('ht-queues-changed', load);
    };
  }, [session]);

  if (!session)
    return (
      <>
        <Login onDone={setSession} />
        <DialogHost />
      </>
    );
  return <Console session={session} updateSession={setSession} loc={loc} go={go} reportId={reportId} setReportId={setReportId} userId={userId} setUserId={setUserId} badge={{ reports: waiting?.reports ?? 0, appeals: waiting?.appeals ?? 0, attendance: waiting?.attendance ?? 0, verification: waiting?.verification ?? 0 }} logout={logout} />;
}

type ConsoleProps = {
  session: Session;
  updateSession: (s: Session) => void;
  loc: { section: SectionId; tab: string };
  go: (section: SectionId, tab?: string, replace?: boolean) => void;
  reportId: string | null;
  setReportId: (id: string | null) => void;
  userId: string | null;
  setUserId: (id: string | null) => void;
  badge: { reports: number; appeals: number; attendance: number; verification: number };
  logout: () => void;
};

function Console({ session: signedIn, updateSession, loc, go, reportId, setReportId, userId, setUserId, badge, logout }: ConsoleProps) {
  const scopeLoad = useLoad(() => api<{ permissions?: Permission[] }>('GET', '/v1/admin/scope'), [signedIn.token]);
  const mfa = useLoad(() => api<MfaStatus>('GET', '/v1/me/mfa'), [signedIn.token]);
  // a reload shows the console straight away from what this browser remembers; the fresh answers replace it when they come
  const [boot] = useState(() => readBoot(signedIn.email));
  const scopeData = scopeLoad.data ?? boot?.scope ?? null;
  const mfaData = mfa.data ?? boot?.mfa ?? null;
  useEffect(() => {
    if (!scopeLoad.data || !mfa.data) return;
    writeBoot(signedIn.email, mfa.data.passwordChangeRequired || (mfa.data.setupNeeded && mfa.data.required) ? null : { scope: scopeLoad.data, mfa: mfa.data });
  }, [scopeLoad.data, mfa.data, signedIn.email]);
  const session: Session = { ...signedIn, permissions: scopeData?.permissions ?? [] };

  const [drawer, setDrawer] = useState(false);
  // The sidebar can be folded to a narrow strip of icons (computers and tablets; on a phone it is the drawer). The choice is
  // remembered in this browser. Ctrl B does the same as the button.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem('ht_admin_side');
      // no choice made yet: a small laptop window starts with the narrow strip of icons, so the page gets the room
      return saved ? saved === 'collapsed' : window.innerWidth > 900 && window.innerWidth <= 1400;
    } catch {
      return false;
    }
  });
  const toggleSide = useCallback(() => {
    setCollapsed((c) => {
      try {
        localStorage.setItem('ht_admin_side', c ? 'open' : 'collapsed');
      } catch {
        /* storage unavailable: it just lasts until the page is reloaded */
      }
      return !c;
    });
  }, []);
  const [back, setBack] = useState<string | null>(() => (loc.section === 'users' ? urlParam('back') : null));
  useEffect(() => {
    if (loc.section !== 'users') setBack(null); // left People some other way: the way back no longer applies
  }, [loc.section]);
  const [passwordChosen, setPasswordChosen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  const sections = allowed(session.role, session.permissions ?? []);
  const section = sections.find((s) => s.id === loc.section) ?? sections[0];
  const tab = section.tabs ? (section.tabs.find((t) => t.id === loc.tab) ?? section.tabs[0]).id : '';
  // an address that is no page of the console at all (a typo, an old link): a "page not found" message, not a silent jump
  const notFound = !SECTIONS.some((s) => s.id === loc.section);
  useEffect(() => {
    // an address this account may not open goes to its first page
    if (scopeLoad.data && section.id !== loc.section && !notFound) go(section.id, '', true);
  }, [scopeLoad.data, section.id, loc.section, notFound]);
  useEffect(() => {
    setDrawer(false);
    mainRef.current?.focus({ preventScroll: true });
  }, [loc.section, loc.tab]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false);
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSide();
        return;
      }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [toggleSide]);

  // a hook, so it sits above every early return below
  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; state: string }>).detail;
      setReportId(null);
      go('reports', 'appeals');
      setUrlParam('appeal', d.id);
      setUrlParam('astate', d.state);
    };
    window.addEventListener('ht-open-appeal', h);
    return () => window.removeEventListener('ht-open-appeal', h);
  });

  // "Open the report" on an appeal: that report, in the Reports list
  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; status?: string }>).detail;
      setUserId(null);
      setReportId(null);
      go('reports', 'reports');
      // a report with an appeal has been decided: under "Action taken" (the decision stands) or "No action needed" (voided by an accepted appeal)
      setUrlParam('status', d.status === 'dismissed' ? 'dismissed' : 'resolved');
      setUrlParam('report', d.id);
    };
    window.addEventListener('ht-open-report', h);
    return () => window.removeEventListener('ht-open-report', h);
  });

  // "Open activity / trip" on a report: the Content page, on that day and searched for it (or the public page, for an account without Content)
  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent<{ type: 'activity' | 'trip'; id: string; title: string; at?: string | null }>).detail;
      if (!sections.some((s) => s.id === 'content')) {
        window.open(`/${d.type === 'trip' ? 't' : 'a'}/${d.id}`, '_blank', 'noopener');
        return;
      }
      const at = d.at ? new Date(d.at) : null;
      const day = at && !isNaN(+at) ? `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}` : null;
      setReportId(null);
      setUserId(null);
      go('content');
      setUrlParam('kind', d.type === 'trip' ? 'trips' : 'activities');
      setUrlParam('q', d.title);
      setUrlParam('day', day);
    };
    window.addEventListener('ht-open-content', h);
    return () => window.removeEventListener('ht-open-content', h);
  });

  if (mfaData?.passwordChangeRequired && !passwordChosen)
    return (
      <>
        <ChoosePassword
          session={signedIn}
          onDone={(s) => {
            setPasswordChosen(true);
            updateSession(s);
          }}
          onSignOut={logout}
        />
        <DialogHost />
      </>
    );
  if (mfaData && mfaData.setupNeeded && mfaData.required)
    return (
      <>
        <AuthShell headline="One more step to keep it secure." sub="A code from your phone protects the console, and everyone's data in it, if a password is ever stolen.">
          <div className="lg-card lg-wide">
            <SecurityPage status={mfaData} onChanged={mfa.reload} forced />
            <button type="button" className="lg-link" onClick={logout}>
              Sign out
            </button>
          </div>
        </AuthShell>
        <DialogHost />
      </>
    );
  // nothing remembered yet (the first sign-in in this browser): a plain loading screen in the console's colours, never the
  // green sign-in panel, so it does not look like being signed out
  if ((!scopeData && !scopeLoad.error) || (!mfaData && !mfa.error))
    return (
      <div className="boot-loading">
        <Loading label="Loading your console…" />
      </div>
    );

  // the page first, then the one opened (its id goes into the new page's address)
  // A person opened from somewhere else remembers where (`back`, in the address, so a reload keeps it):
  // "report:<id>:<list>" = that report in that list, "appeals" / "noshows" = that tab. People shows a button back to it.
  const openUser = (id: string, from?: string) => {
    go('users');
    setUserId(id);
    setUrlParam('back', from ?? null);
    setBack(from ?? null);
  };
  const goBack = () => {
    if (!back) return;
    const [kind, reportId, list] = back.split(':');
    setUserId(null);
    setBack(null);
    if (kind === 'report') {
      go('reports', 'reports');
      // the report's page opens on the same list with the same report selected (Reports reads these from the address)
      setUrlParam('status', list && list !== 'waiting' ? list : null);
      setUrlParam('report', reportId || null);
    } else if (kind === 'noshows') go('attendance');
    else go('reports', kind);
  };
  const backLabel = !back ? null : back.startsWith('report:') ? 'Back to the report' : back === 'appeals' ? 'Back to appeals' : back === 'noshows' ? 'Back to attendance' : null;
  const openReport = (id: string) => (go('reports', 'reports'), setReportId(id));
  // every report about one person, in every state: the Reports page opens searched for them, on "Against"
  const showReportsAbout = (term: string) => {
    setReportId(null);
    go('reports', 'reports');
    setUrlParam('q', term);
    setUrlParam('who', 'against');
  };
  const nav = (id: SectionId) => (setReportId(null), setUserId(null), go(id));
  const count = (id: SectionId) => (id === 'reports' ? badge.reports + badge.appeals : id === 'attendance' ? badge.attendance : id === 'verification' ? badge.verification : 0);
  // what each sidebar number includes, said in words (hover or screen reader), so it can be matched against the pages
  const countNote = (id: SectionId) =>
    id === 'reports'
      ? `${count(id)} waiting: ${badge.reports} reports and ${badge.appeals} appeals. Deleted accounts are not counted.`
      : id === 'attendance'
        ? `${count(id)} attendance records waiting (pending and disputed, plus host reports). Deleted accounts are not counted.`
        : id === 'verification'
        ? `${count(id)} people waiting for a manual identity review (the Waiting tab). Deleted accounts are not counted.`
        : '';

  let body: ReactNode = null;
  const key = `${section.id}/${tab}`;
  const fromDashboard = (p: string) => {
    setReportId(null); // "All reports" is the list, not the report opened last time
    setUserId(null);
    // a card of a part this account may not open does nothing when clicked
    const target = p === 'verifications' ? 'verification' : p === 'noshows' ? 'attendance' : p === 'appeals' ? 'reports' : p;
    if (!sections.some((s) => s.id === target)) return;
    if (p === 'appeals') return go('reports', 'appeals');
    if (SECTIONS.some((s) => s.id === target)) return go(target as SectionId);
  };
  if (key === 'dashboard/') body = <OverviewPage go={fromDashboard} openReport={openReport} canReports={session.role === 'admin' || !!session.permissions?.includes('reports')} />;
  // Reports and Appeals share one top (heading, search bar, filter row); only what is below it changes between the two tabs
  if (key === 'reports/reports' || key === 'reports/appeals') body = <ReportsHub tab={tab === 'appeals' ? 'appeals' : 'reports'} me={session} openUser={openUser} focusId={reportId} onClearFocus={() => setReportId(null)} />;
  if (key === 'attendance/') body = <NoShowsPage me={session} openUser={openUser} />;
  if (key === 'verification/') body = <VerificationsPage me={session} />;
  if (key === 'users/') body = <UsersPage me={session} focusId={userId} onClearFocus={() => (setUserId(null), setBack(null), setUrlParam('back', null))} openReport={openReport} onShowReports={showReportsAbout} backLabel={backLabel} onBack={goBack} />;
  if (key === 'content/') body = <ContentPage me={session} />;
  if (key === 'team/') body = <StaffPage me={session} />;
  // Settings: three cards (HERE, THERE, two-step sign-in); each opens its own settings
  // Settings: Here and There side by side (admins), and two-step sign-in
  const settingsTabs = section.id === 'settings' ? (section.tabs ?? []).map((t) => t.id) : [];
  if (key === 'settings/overview')
    body = (
      <SettingsHome
        me={session}
        security={settingsTabs.includes('security')}
        integrations={settingsTabs.includes('integrations')}
        mfaOn={mfaData ? mfaData.enabled : null}
        go={(t, f) => {
          go('settings', t);
          if (f) setUrlParam(f === 'setup' ? 'setup' : 'focus', f === 'setup' ? '1' : f);
        }}
      />
    );
  if (key === 'settings/integrations') body = <IntegrationsPage />;
  if (key === 'settings/security' && mfaData) body = <SecurityPage status={mfaData} onChanged={mfa.reload} />;
  if (key === 'audit/') body = <AuditPage openReport={openReport} />;
  if (notFound)
    body = (
      <PageFrame title="Page not found" sub="This address is not a page of the console. It may have been mistyped or moved.">
        <button type="button" className="btn primary" onClick={() => go(sections[0].id, '', true)}>
          Go to {sections[0].label}
        </button>
      </PageFrame>
    );

  // Settings has no tab bar: the cards are the way in, and HERE / THERE each hold their limit and categories on one page.
  const toSettings = (
    <button type="button" className="link" onClick={() => go('settings', 'overview')}>
      ‹ Settings
    </button>
  );
  const settingsFrame: { eyebrow?: ReactNode; title: string; sub?: ReactNode; extra?: ReactNode } =
    section.id !== 'settings'
      ? { title: section.label }
      : tab === 'security'
            ? {
                eyebrow: toSettings,
                title: 'Two-step sign-in',
                extra: mfaData ? <Chip value={mfaData.enabled ? 'On' : 'Off'} tone={mfaData.enabled ? 'ok' : 'plain'} /> : undefined,
                sub: mfaData?.enabled ? 'Signing in asks for your password and a code from your authenticator app.' : 'Right now, signing in only asks for your password. Add a code from your phone so nobody else can get in, even if they know it.',
              }
            : tab === 'integrations'
              ? { eyebrow: toSettings, title: 'Integrations', sub: 'The email and identity-verification services, and which one is on. Passwords and keys are stored encrypted and are never shown again.' }
              : { title: 'Settings' };
  const tabs =
    section.id === 'settings' ? null : section.tabs && section.tabs.length > 1 ? (
      <Tabs label={section.label} value={tab} onChange={(t) => (setReportId(null), setUserId(null), go(section.id, t))} options={section.tabs.map((t) => ({ id: t.id, label: t.label, count: t.id === 'reports' ? badge.reports : t.id === 'appeals' ? badge.appeals : t.id === 'noshows' ? badge.attendance : undefined }))} />
    ) : null;

  const shown = sections;
  const groups = [...new Set(shown.map((s) => s.group))];
  return (
    <div className={collapsed ? 'shell collapsed' : 'shell'}>
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), mainRef.current?.focus())}>
        Skip to content
      </a>
      <aside className={drawer ? 'side open' : 'side'} aria-label="Sidebar">
        <div className="side-top">
          <div className="brand">
            <img className="brand-logo" src={lamisLogo} alt="LAMIS" />
            <img className="brand-mark" src={lamisMark} alt="LAMIS" />
            <span className="brand-sub">Admin</span>
          </div>
          <button type="button" className="side-toggle" onClick={toggleSide} aria-expanded={!collapsed} aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'} title={collapsed ? 'Expand the sidebar (Ctrl B)' : 'Collapse the sidebar (Ctrl B)'}>
            <Icon name="panelLeft" />
          </button>
        </div>
        <nav aria-label="Main">
          {groups.map((g) => (
            <div key={g} style={{ display: 'contents' }}>
              <div className="nav-group">{g}</div>
              {shown
                .filter((s) => s.group === g)
                .map((s) => (
                  <button key={s.id} className={section.id === s.id && !notFound ? 'nav active' : 'nav'} aria-current={section.id === s.id && !notFound ? 'page' : undefined} title={collapsed ? s.label : undefined} onClick={() => nav(s.id)}>
                    <Icon name={s.icon} />
                    <span className="nav-label">{s.label}</span>
                    {!!count(s.id) && (
                      <span className={s.id === 'reports' || s.id === 'verification' ? 'badge hot' : 'badge'} aria-label={countNote(s.id) || `${count(s.id)} waiting`} title={countNote(s.id) || undefined}>
                        {count(s.id)}
                      </span>
                    )}
                  </button>
                ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <div className="side-account">
          <PopMenu
            label="Your account"
            buttonClass="side-user"
            align="start"
            trigger={
              <>
                <Avatar name={session.name} />
                <span className="info">
                  <b>{session.name}</b>
                  <span>{session.email}</span>
                </span>
              </>
            }
            header={
              <>
                <strong>{session.name}</strong>
                <span className="muted small">
                  {roleLabel(session.role)}
                </span>
              </>
            }
            items={[
              { label: 'Security and two-step sign-in', onSelect: () => go('settings', 'security') },
            ]}
          />
          <button type="button" className="side-signout" onClick={logout} aria-label="Sign out" title="Sign out">
            <Icon name="logout" />
          </button>
          </div>
        </div>
      </aside>
      <div className={drawer ? 'scrim show' : 'scrim'} onClick={() => setDrawer(false)} aria-hidden="true" />
      <div className="workspace">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Open the menu" aria-expanded={drawer} onClick={() => setDrawer(true)}>
            <Icon name="menu" />
          </button>
          <div className="brand">
            <img className="brand-logo" src={lamisLogo} alt="LAMIS" />
            <span className="brand-sub">Admin</span>
          </div>
        </header>
        <main className="main" id="main" ref={mainRef} tabIndex={-1}>
          {section.tabs && !notFound ? (
            // a section with tabs: its heading and tab bar are built once, only the page under them changes between tabs
            <PageFrame key={section.id} eyebrow={settingsFrame.eyebrow} title={settingsFrame.title} titleExtra={settingsFrame.extra} sub={settingsFrame.sub} tabs={tabs}>
              {body}
            </PageFrame>
          ) : (
            <PageMeta.Provider value={{}}>{body}</PageMeta.Provider>
          )}
        </main>
      </div>
      <DialogHost />
    </div>
  );
}

// ---------------------------------------------------------------- sign-in
type LoginReply = { token?: string; refreshToken?: string; mfaRequired?: boolean; mfaToken?: string; user?: { email: string; role: Role; profile?: { displayName: string } } };

function Login({ onDone }: { onDone: (s: Session) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<{ mfaToken: string } | null>(null); // the password was right: now the code
  const [code, setCode] = useState('');
  const [showPw, setShowPw] = useState(false);

  const finish = (r: LoginReply) => {
    if (!r.token || !r.user) throw new Error('Sign-in failed.');
    if (!STAFF.includes(r.user.role)) throw new Error('This account does not have staff access.');
    const s: Session = { token: r.token, refreshToken: r.refreshToken, email: r.user.email, role: r.user.role, name: r.user.profile?.displayName ?? r.user.email };
    setToken(s.token);
    setRefreshToken(s.refreshToken ?? null);
    saveSession(s);
    onDone(s);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (step) {
        finish(await api<LoginReply>('POST', '/v1/auth/mfa/verify', { mfaToken: step.mfaToken, code }));
      } else {
        const r = await api<LoginReply>('POST', '/v1/auth/login', { email, password });
        if (r.mfaRequired && r.mfaToken) {
          setStep({ mfaToken: r.mfaToken });
          setPassword('');
        } else finish(r);
      }
    } catch (err) {
      setError(errMsg(err));
      if (step && /took too long/i.test(errMsg(err))) setStep(null); // the pass expired: start again
    } finally {
      setBusy(false);
    }
  };

  const eye = (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {showPw ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 6.2A9.9 9.9 0 0 1 12 6c5 0 8.5 4.2 9.5 6a11 11 0 0 1-2.6 3.1M6.3 7.6A11 11 0 0 0 2.5 12c1 1.8 4.5 6 9.5 6 1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </>
      ) : (
        <>
          <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  );

  if (step)
    return (
      <AuthShell headline="Almost there." sub="Type the code from your authenticator app to finish signing in.">
        <form className="lg-card" onSubmit={submit}>
          <p className="lg-card-eyebrow">Two-step sign-in</p>
          <h1 className="lg-title">Enter your code</h1>
          <p className="lg-sub">Open your authenticator app and type the 6-digit code for LAMIS. Lost your phone? Use one of your recovery codes instead.</p>
          <ErrorBanner message={error} />
          <label className="lg-field lg-code">
            Code
            <input inputMode="text" autoComplete="one-time-code" placeholder="000000" required autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <button className="lg-btn" disabled={busy || code.trim().length < 6}>
            {busy ? 'Checking…' : 'Sign in'}
            {!busy && <Icon name="arrow" />}
          </button>
          <button type="button" className="lg-link" onClick={() => (setStep(null), setCode(''), setError(null))}>
            Back
          </button>
        </form>
      </AuthShell>
    );

  return (
    <AuthShell headline="Keep every meet-up safe and fair." sub="Reports, identity checks and appeals get decided here, calmly and on the record.">
      <form className="lg-card" onSubmit={submit}>
        <p className="lg-card-eyebrow">Welcome back</p>
        <h1 className="lg-title">Staff sign-in</h1>
        <ErrorBanner message={error} />
        <div className="lg-form">
          <label className="lg-field">
            Email
            <input type="email" autoComplete="username" placeholder="you@herethere.local" required autoFocus value={email} onChange={(e) => (setEmail(e.target.value), setError(null))} />
          </label>
          <label className="lg-field">
            Password
            <span className="lg-pass">
              <input type={showPw ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => (setPassword(e.target.value), setError(null))} />
              <button type="button" className="lg-eye" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'} aria-pressed={showPw}>
                {eye}
              </button>
            </span>
          </label>
        </div>
        <button className="lg-btn" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
          {!busy && <Icon name="arrow" />}
        </button>
        <p className="lg-note">Staff accounts only. Every action you take is recorded in the audit log.</p>
      </form>
    </AuthShell>
  );
}
