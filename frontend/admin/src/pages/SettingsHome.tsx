import { can, mayDo, type Session } from '../api';
import { Chip, Icon, Page } from '../ui';
import { CategoriesPanel } from './Categories';
import { LimitCard } from './Limit';

/**
 * Settings opens here. On top: Integrations, and two-step sign-in (a plain on / off choice, its own page). Below: Planning, one card
 * for Here (activities) on the left and one for There (trips) on the right, each holding that side's planning window and its categories.
 */
export function SettingsHome({ me, security, integrations, mfaOn, go }: { me: Session; security: boolean; integrations?: boolean; mfaOn: boolean | null; go: (tab: string, focus?: string) => void }) {
  // the planning window (time limit) and the radius (place limit): admins, and staff an admin switched either one on for
  const planning = can.admin(me.role) || mayDo(me, 'set_time_limit') || mayDo(me, 'set_place_limit');
  const categories = can.moderate(me.role); // the categories: staff too (Integrations stay with admins)
  return (
    <Page fill title="Settings">
      {integrations && (
        <section aria-label="Integrations">
          <div className="set-security">
            <span className="set-security-icon">
              <Icon name="key" />
            </span>
            <div className="set-security-text">
              <span className="set-security-title">Integrations</span>
              <p>Email, SMS and identity verification: set them up here and choose which one the app uses.</p>
            </div>
            <button type="button" className="btn primary" onClick={() => go('integrations')}>
              Manage
            </button>
          </div>
        </section>
      )}
      {security && (
        <section aria-label="Security">
          <div className="set-security">
            <span className="set-security-icon">
              <Icon name="shield" />
            </span>
            <div className="set-security-text">
              <span className="set-security-title">
                Two-step sign-in
                {mfaOn !== null && <Chip value={mfaOn ? 'On' : 'Off'} tone={mfaOn ? 'ok' : 'plain'} />}
              </span>
              <p>Ask for a code from your phone as well as your password. You’ll also get recovery codes in case you lose your phone.</p>
            </div>
            <button type="button" className={mfaOn ? 'btn' : 'btn primary'} onClick={() => go('security', mfaOn ? undefined : 'setup')}>
              {mfaOn ? 'Manage' : 'Turn on'}
            </button>
          </div>
        </section>
      )}
      {categories && (
        <section className="set-planning" aria-label="Categories">
          <div className="set-grid">
            <CategoriesPanel kind="here" limit={planning ? <LimitCard me={me} side="here" /> : undefined} />
            <CategoriesPanel kind="there" limit={planning ? <LimitCard me={me} side="there" /> : undefined} />
          </div>
        </section>
      )}
    </Page>
  );
}
