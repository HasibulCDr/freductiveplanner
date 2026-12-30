import { useEffect, useMemo, useRef, useState } from 'react';
import { formatShortDate } from '../../data/seed';

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD
  onChange: (iso: string) => void;
  ariaLabel?: string;
  placeholder?: string;
  align?: 'left' | 'right';
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso: string): Date {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function DatePickerField({
  value,
  onChange,
  ariaLabel,
  placeholder = 'Select date',
  align = 'right',
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());

  const todayIso = useMemo(() => toIsoDate(new Date()), []);

  useEffect(() => {
    if (open) {
      const base = value ? parseIsoDate(value) : new Date();
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
    }
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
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
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const monthLabel = useMemo(
    () =>
      new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [viewYear, viewMonth]
  );

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const startDate = new Date(viewYear, viewMonth, 1 - startOffset);
    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + idx);
      return {
        iso: toIsoDate(d),
        day: d.getDate(),
        inCurrentMonth: d.getMonth() === viewMonth,
      };
    });
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const pickDate = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const pickPlusDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    pickDate(toIsoDate(d));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full rounded-md border bg-surface-container-lowest px-3 py-2 text-body-md flex items-center justify-between gap-2 text-left transition-colors duration-state-change focus:outline-none ${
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
            calendar_today
          </span>
          <span
            className={`truncate tabular-nums ${
              value ? 'text-on-surface' : 'text-on-surface-variant'
            }`}
          >
            {value ? formatShortDate(value) : placeholder}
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
          aria-label="Choose target date"
          className={`absolute ${align === 'left' ? 'left-0' : 'right-0'} mt-1.5 z-40 w-[280px] rounded-xl border border-outline bg-surface-container-lowest p-3.5 shadow-xl flex flex-col gap-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_left
              </span>
            </button>
            <span className="font-headline text-label-lg font-bold text-on-surface">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="font-label text-label-sm text-on-surface-variant py-1 select-none"
              >
                {wd}
              </span>
            ))}
            {calendarCells.map((cell) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => pickDate(cell.iso)}
                  aria-label={formatShortDate(cell.iso)}
                  aria-pressed={isSelected}
                  className={`mx-auto w-8 h-8 rounded-full text-label-md tabular-nums flex items-center justify-center transition-colors duration-state-change ${
                    isSelected
                      ? 'bg-primary text-on-primary font-bold'
                      : isToday
                        ? 'ring-1 ring-secondary bg-secondary-container/60 text-on-secondary-container font-semibold'
                        : cell.inCurrentMonth
                          ? 'text-on-surface hover:bg-surface-container'
                          : 'text-on-surface-variant/40 hover:bg-surface-container/70'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-outline flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => pickDate(todayIso)}
                className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-secondary-container hover:text-on-secondary-container text-on-surface font-label text-label-sm transition-colors duration-state-change"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => pickPlusDays(30)}
                className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-secondary-container hover:text-on-secondary-container text-on-surface font-label text-label-sm transition-colors duration-state-change"
              >
                +30d
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-label-sm font-label text-on-surface-variant hover:text-on-surface px-1.5 py-1"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
