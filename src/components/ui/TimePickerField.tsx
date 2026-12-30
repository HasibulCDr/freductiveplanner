import { useEffect, useMemo, useRef, useState } from 'react';

interface TimePickerFieldProps {
  value: string; // 24-hour "HH:MM"
  onChange: (value: string) => void;
  ariaLabel?: string;
  align?: 'left' | 'right';
}

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1); // 1..12
const MINUTES_ALL = Array.from({ length: 60 }, (_, i) => i); // 0..59 for exact minute scheduling

const QUICK_TIMES = [
  { label: '9 AM', value: '09:00' },
  { label: '1 PM', value: '13:00' },
  { label: '4 PM', value: '16:00' },
  { label: '7 PM', value: '19:00' },
];

export function formatTime12h(hhmm: string): string {
  const parts = hhmm.split(':').map(Number);
  if (parts.length !== 2 || parts.some(Number.isNaN)) return hhmm;
  const [h24, m] = parts;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function parseTime24(hhmm: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const parts = hhmm.split(':').map(Number);
  const h24 = parts.length === 2 && !Number.isNaN(parts[0]) ? Math.max(0, Math.min(23, parts[0])) : 9;
  const minute =
    parts.length === 2 && !Number.isNaN(parts[1]) ? Math.max(0, Math.min(59, parts[1])) : 0;
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, period };
}

function toTime24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function TimePickerField({
  value,
  onChange,
  ariaLabel = 'Select time',
  align = 'left',
}: TimePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => parseTime24(value), [value]);

  useEffect(() => {
    if (!open) return;

    const updatePlacement = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const estimatedPopoverHeight = 320;
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUp(spaceBelow < estimatedPopoverHeight && spaceAbove > spaceBelow);
    };

    updatePlacement();

    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', updatePlacement);
    window.addEventListener('scroll', updatePlacement, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', updatePlacement);
      window.removeEventListener('scroll', updatePlacement, true);
    };
  }, [open]);

  const minuteOptions = MINUTES_ALL;

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full rounded-md border bg-surface-container-lowest px-3 py-2 text-body-sm flex items-center justify-between gap-2 text-left transition-colors duration-state-change focus:outline-none ${
          open
            ? 'border-secondary ring-2 ring-secondary-container text-on-surface'
            : 'border-outline hover:border-secondary/60 text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span
            className="material-symbols-outlined text-body-lg text-on-secondary-container shrink-0"
            aria-hidden="true"
          >
            schedule
          </span>
          <span className="font-label text-label-md text-on-surface tabular-nums truncate">
            {formatTime12h(value)}
          </span>
        </span>
        <span
          className={`material-symbols-outlined text-title-md text-on-surface-variant shrink-0 transition-transform duration-state-change ${
            open ? 'rotate-180 text-on-secondary-container' : ''
          }`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={ariaLabel}
          className={`absolute ${
            openUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } ${
            align === 'right' ? 'left-0 sm:left-auto sm:right-0' : 'left-0'
          } z-40 w-[264px] max-w-[calc(100vw-2rem)] rounded-xl border border-outline bg-surface-container-lowest p-3.5 shadow-xl flex flex-col gap-3 overscroll-contain`}
        >
          {/* AM / PM toggle */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
              {formatTime12h(value)}
            </span>
            <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-surface-container border border-outline">
              {(['AM', 'PM'] as const).map((period) => {
                const active = parsed.period === period;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => onChange(toTime24(parsed.hour12, parsed.minute, period))}
                    className={`px-2.5 py-0.5 rounded-full font-label text-label-sm transition-colors duration-state-change ${
                      active
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {period}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hour & Minute selector columns */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-label text-on-surface-variant text-center">
                Hour
              </span>
              <div className="max-h-40 overflow-y-auto overscroll-contain no-scrollbar flex flex-col gap-1 rounded-lg bg-surface-container-low border border-outline p-1">
                {HOURS_12.map((h) => {
                  const selected = parsed.hour12 === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => onChange(toTime24(h, parsed.minute, parsed.period))}
                      className={`py-1 rounded-md text-body-sm tabular-nums transition-colors duration-state-change ${
                        selected
                          ? 'bg-primary-container text-on-primary-container font-semibold'
                          : 'text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {String(h).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-label text-on-surface-variant text-center">
                Minute
              </span>
              <div className="max-h-40 overflow-y-auto overscroll-contain no-scrollbar flex flex-col gap-1 rounded-lg bg-surface-container-low border border-outline p-1">
                {minuteOptions.map((m) => {
                  const selected = parsed.minute === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onChange(toTime24(parsed.hour12, m, parsed.period))}
                      className={`py-1 rounded-md text-body-sm tabular-nums transition-colors duration-state-change ${
                        selected
                          ? 'bg-primary-container text-on-primary-container font-semibold'
                          : 'text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {String(m).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Presets & Done */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline">
            <div className="flex flex-wrap items-center gap-1">
              {QUICK_TIMES.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    onChange(preset.value);
                    setOpen(false);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-label border transition-colors duration-state-change ${
                    value === preset.value
                      ? 'bg-secondary-container border-secondary text-on-secondary-container'
                      : 'bg-surface-container-low border-outline text-on-surface-variant hover:text-on-surface hover:border-secondary/60'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-3 py-1 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-90 shrink-0"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
