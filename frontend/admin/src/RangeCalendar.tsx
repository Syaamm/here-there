import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './ui';
import './RangeCalendar.css';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (v: string) => (v ? new Date(`${v}T00:00:00`) : null);
const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/**
 * One calendar to choose a first and a last day: click the first day, then the last. Clicking a day before the first one starts
 * again from it, so the first day is never after the last. Days after `max` (when given) cannot be chosen. A single click twice is one day.
 */
export function RangeCalendar({ anchor, from, to, max, onPick, onClose, closeOnAnchor }: { anchor: HTMLElement | null; from: string; to: string; max?: string; onPick: (from: string, to: string) => void; onClose: () => void; /** a press on the control the calendar hangs from closes it (so that control's own dropdown never opens on top of the calendar) */ closeOnAnchor?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const modeRef = useRef<'days' | 'months' | 'years'>('days');
  const [month, setMonth] = useState(() => {
    const d = parse(to) ?? new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  // days of a month, months of a year, or a page of years: click the title to go up one level
  const [mode, setMode] = useState<'days' | 'months' | 'years'>('days');
  const [yearFrom, setYearFrom] = useState(() => month.getFullYear() - 5);
  modeRef.current = mode;
  const [start, setStart] = useState<string | null>(null); // the first day, while the last is still to be chosen
  const [hover, setHover] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false); // "Clear" was pressed: the earlier range is no longer drawn, a new one starts
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!anchor) return;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const w = panel.current?.offsetWidth ?? 264;
      setPos({ top: r.bottom + 8, left: Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor]);

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t)) return;
      if (anchor?.contains(t) && !closeOnAnchor) return;
      onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (modeRef.current !== 'days') return setMode('days');
      onClose();
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [anchor, onClose, closeOnAnchor]);

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => iso(new Date(month.getFullYear(), month.getMonth(), i + 1)))];
  const title = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const atMax = !!max && iso(new Date(month.getFullYear(), month.getMonth() + 1, 1)) > max;

  // the span drawn on the grid: the chosen range, or the first day to wherever the pointer is
  const lo = start ?? (cleared ? '' : from);
  const hi = start ? (hover && hover >= start ? hover : start) : cleared ? '' : to;
  // the two boxes above the grid say which date is being chosen now, and show what is chosen so far
  const endShown = start ? (hover && hover > start ? hover : '') : cleared ? '' : to;
  const nice = (d: string) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const hasAny = !!start || (!cleared && !!(from || to));

  const choose = (d: string) => {
    if (max && d > max) return;
    if (!start || d < start) return setStart(d);
    onPick(start, d);
  };
  const clear = () => {
    setStart(null);
    setHover(null);
    setCleared(true);
  };

  return createPortal(
    <div ref={panel} className="rc" style={{ top: pos?.top ?? -999, left: pos?.left ?? -999 }} role="dialog" aria-label="Choose the first and the last day">
      {mode === 'days' ? (
        <div className="rc-head">
          <button type="button" className="rc-nav" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month">
            <span style={{ display: 'grid', transform: 'rotate(90deg)' }}>
              <Icon name="chevron" />
            </span>
          </button>
          <button type="button" className="rc-title" aria-label={`${title}: choose a month or year`} onClick={() => setMode('months')}>
            {title}
          </button>
          <button type="button" className="rc-nav" disabled={atMax} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month">
            <span style={{ display: 'grid', transform: 'rotate(-90deg)' }}>
              <Icon name="chevron" />
            </span>
          </button>
        </div>
      ) : mode === 'months' ? (
        <>
          <div className="rc-head">
            <button type="button" className="rc-nav" onClick={() => setMonth(new Date(month.getFullYear() - 1, month.getMonth(), 1))} aria-label="Previous year">
              <span style={{ display: 'grid', transform: 'rotate(90deg)' }}>
                <Icon name="chevron" />
              </span>
            </button>
            <button type="button" className="rc-title" aria-label={`${month.getFullYear()}: choose a year`} onClick={() => (setYearFrom(month.getFullYear() - 5), setMode('years'))}>
              {month.getFullYear()}
            </button>
            <button type="button" className="rc-nav" disabled={month.getFullYear() >= (max ? Number(max.slice(0, 4)) : 9999)} onClick={() => setMonth(new Date(month.getFullYear() + 1, month.getMonth(), 1))} aria-label="Next year">
              <span style={{ display: 'grid', transform: 'rotate(-90deg)' }}>
                <Icon name="chevron" />
              </span>
            </button>
          </div>
          <div className="rc-pick" role="group" aria-label="Months">
            {Array.from({ length: 12 }, (_, m) => {
              const gone = !!max && iso(new Date(month.getFullYear(), m, 1)) > max;
              return (
                <button key={m} type="button" disabled={gone} className={`rc-opt${m === month.getMonth() ? ' sel' : ''}`} onClick={() => (setMonth(new Date(month.getFullYear(), m, 1)), setMode('days'))}>
                  {new Date(2000, m, 1).toLocaleDateString('en-GB', { month: 'short' })}
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <div className="rc-head">
            <button type="button" className="rc-nav" onClick={() => setYearFrom(yearFrom - 12)} aria-label="Earlier years">
              <span style={{ display: 'grid', transform: 'rotate(90deg)' }}>
                <Icon name="chevron" />
              </span>
            </button>
            <strong>
              {yearFrom} – {yearFrom + 11}
            </strong>
            <button type="button" className="rc-nav" disabled={yearFrom + 11 >= (max ? Number(max.slice(0, 4)) : 9999)} onClick={() => setYearFrom(yearFrom + 12)} aria-label="Later years">
              <span style={{ display: 'grid', transform: 'rotate(-90deg)' }}>
                <Icon name="chevron" />
              </span>
            </button>
          </div>
          <div className="rc-pick" role="group" aria-label="Years">
            {Array.from({ length: 12 }, (_, i) => {
              const y = yearFrom + i;
              return (
                <button key={y} type="button" disabled={y > (max ? Number(max.slice(0, 4)) : 9999)} className={`rc-opt${y === month.getFullYear() ? ' sel' : ''}`} onClick={() => (setMonth(new Date(y, month.getMonth(), 1)), setMode('months'))}>
                  {y}
                </button>
              );
            })}
          </div>
        </>
      )}
      {mode === 'days' && (
      <>
      <div className="rc-fields" role="group" aria-label="Chosen dates">
        <div className={start ? 'rc-field' : 'rc-field on'} aria-current={!start}>
          <span>Start date</span>
          <strong>{nice(lo) || 'Select'}</strong>
        </div>
        <div className={start ? 'rc-field on' : 'rc-field'} aria-current={!!start}>
          <span>End date</span>
          <strong>{nice(endShown) || 'Select'}</strong>
        </div>
      </div>
      <p className="rc-hint" aria-live="polite">{start ? 'Now click the end date' : 'Click the start date'}</p>
      <div className="rc-grid" onMouseLeave={() => setHover(null)}>
        {WEEK.map((w) => (
          <span key={w} className="rc-dow">
            {w}
          </span>
        ))}
        {cells.map((d, i) =>
          d ? (
            <button
              key={d}
              type="button"
              disabled={!!max && d > max}
              className={['rc-day', lo && d >= lo && d <= hi ? 'in' : '', d === lo ? 'edge' : '', d === hi ? 'edge' : '', d === iso(new Date()) ? 'today' : ''].filter(Boolean).join(' ')}
              onMouseEnter={() => setHover(d)}
              onClick={() => choose(d)}
              aria-label={new Date(`${d}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + (d === lo ? ', start date' : '') + (d === hi && hi !== lo ? ', end date' : '')}
            >
              {Number(d.slice(8))}
            </button>
          ) : (
            <span key={`e${i}`} />
          ),
        )}
      </div>
      </>
      )}
      <div className="rc-foot">
        <button type="button" className="rc-clear" disabled={!hasAny} onClick={clear}>
          Clear
        </button>
      </div>
    </div>,
    document.body,
  );
}
