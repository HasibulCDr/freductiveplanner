import { useEffect, useRef, useState } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  icon?: string;
  dotClass?: string;
}

interface SelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  variant?: 'default' | 'pill' | 'chip';
  menuAlign?: 'left' | 'right';
  menuWidthClass?: string;
}

export function SelectField({
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  ariaLabel,
  variant = 'default',
  menuAlign = 'left',
  menuWidthClass,
}: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value);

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

  const triggerClass =
    variant === 'chip'
      ? `inline-flex items-center justify-between gap-1.5 px-3 py-1 rounded-full font-label text-label-sm border transition-colors duration-state-change focus:outline-none ${
          open
            ? 'bg-secondary-container text-on-secondary-container border-secondary ring-2 ring-secondary-container'
            : 'bg-secondary-container text-on-secondary-container border-transparent hover:border-secondary/50 focus:ring-2 focus:ring-secondary'
        }`
      : variant === 'pill'
        ? `inline-flex items-center justify-between gap-2 rounded-full border bg-surface-container-lowest px-4 py-2 text-body-sm transition-colors duration-state-change focus:outline-none min-w-[148px] ${
            open
              ? 'border-secondary ring-2 ring-secondary-container text-on-surface'
              : 'border-outline hover:border-secondary/60 text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container'
          }`
        : `w-full rounded-md border bg-surface-container-lowest px-3 py-2 text-body-md flex items-center justify-between gap-2 text-left transition-colors duration-state-change focus:outline-none ${
            open
              ? 'border-secondary ring-2 ring-secondary-container text-on-surface'
              : 'border-outline hover:border-secondary/60 text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container'
          }`;

  const menuPositionClass =
    menuWidthClass
      ? `${menuAlign === 'right' ? 'left-0 md:left-auto md:right-0' : 'left-0'} ${menuWidthClass}`
      : 'left-0 right-0';

  return (
    <div ref={containerRef} className={variant === 'default' ? 'relative' : 'relative inline-block'}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={triggerClass}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected?.dotClass && (
            <span className={`w-2 h-2 rounded-full shrink-0 ${selected.dotClass}`} aria-hidden="true" />
          )}
          {!selected?.dotClass && selected?.icon && (
            <span
              className="material-symbols-outlined text-body-lg text-on-secondary-container shrink-0"
              aria-hidden="true"
            >
              {selected.icon}
            </span>
          )}
          <span className={`truncate ${selected ? '' : 'text-on-surface-variant'}`}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <span
          className={`material-symbols-outlined shrink-0 transition-transform duration-state-change ${
            variant === 'chip' ? 'text-body-md' : 'text-title-md text-on-surface-variant'
          } ${open ? 'rotate-180 text-on-secondary-container' : ''}`}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute ${menuPositionClass} mt-1.5 z-40 rounded-xl border border-outline bg-surface-container-lowest p-1.5 shadow-xl flex flex-col gap-0.5 max-h-60 overflow-y-auto no-scrollbar`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-body-sm transition-colors duration-state-change text-left ${
                    isSelected
                      ? 'bg-secondary-container text-on-secondary-container font-label'
                      : 'text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {opt.dotClass ? (
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dotClass}`}
                        aria-hidden="true"
                      />
                    ) : opt.icon ? (
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-md shrink-0 ${
                          isSelected
                            ? 'bg-surface-container-lowest text-on-secondary-container'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          {opt.icon}
                        </span>
                      </span>
                    ) : null}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && (
                    <span
                      className="material-symbols-outlined text-body-lg text-on-secondary-container shrink-0"
                      aria-hidden="true"
                    >
                      check
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
