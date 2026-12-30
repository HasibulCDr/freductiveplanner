import { useState } from 'react';

const LEVEL_CLASSES = [
  'bg-heatmap-0',
  'bg-heatmap-1',
  'bg-heatmap-2',
  'bg-heatmap-3',
  'bg-heatmap-4',
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface HeatmapProps {
  levels: number[];
  showDayDates?: boolean;
}

export function Heatmap({ levels, showDayDates = false }: HeatmapProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const weekCount = Math.max(1, Math.ceil(levels.length / 7));

  // End on the current week's Sunday so every column aligns strictly Mon (row 0) -> Sun (row 6)
  const getCellDateLabel = (idx: number) => {
    const daysAgo = levels.length - 1 - idx;
    const now = new Date();
    const offsetFromMonday = (now.getDay() + 6) % 7;
    const weekSunday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - offsetFromMonday + 6
    );
    weekSunday.setDate(weekSunday.getDate() - daysAgo);
    return weekSunday.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const getSessionText = (lvl: number) =>
    lvl === 0 ? 'No completed sessions' : `${lvl} completed session${lvl === 1 ? '' : 's'}`;

  return (
    <div className="relative flex flex-col gap-2 w-full">
      <div className="flex gap-2 items-stretch justify-center w-full p-1.5">
        <div className="grid grid-rows-7 gap-1 sm:gap-1.5 text-label-sm text-on-surface-variant pr-0.5 shrink-0 select-none">
          {DAYS.map((day) => (
            <span key={day} className="flex items-center leading-none">
              {day}
            </span>
          ))}
        </div>
        <div
          onMouseLeave={() => setHoveredIdx(null)}
          style={{ gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))` }}
          className="grid grid-flow-col grid-rows-7 gap-1 sm:gap-1.5 flex-1 items-center justify-items-center"
        >
          {levels.map((lvl, idx) => {
            const safeLvl = Math.min(4, Math.max(0, lvl));
            const isHovered = hoveredIdx === idx;
            const dateLabel = showDayDates ? getCellDateLabel(idx) : `Day ${idx + 1}`;
            const titleText = `${dateLabel}: ${getSessionText(safeLvl)}`;
            return (
              <button
                key={idx}
                type="button"
                aria-label={titleText}
                title={titleText}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                className={`relative block w-full max-w-[18px] aspect-square rounded-sm ${LEVEL_CLASSES[safeLvl]} transition-transform duration-state-change focus:outline-none ${
                  isHovered
                    ? 'scale-125 z-10 ring-2 ring-on-surface/40 shadow-sm'
                    : 'hover:scale-125 hover:z-10 hover:ring-2 hover:ring-on-surface/40'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Fixed-height status line prevents layout shift and hover flicker on edge cells */}
      <div className="h-5 flex items-center justify-center text-label-sm tabular-nums select-none">
        {hoveredIdx !== null ? (
          <span className="text-on-secondary-container">
            {showDayDates ? getCellDateLabel(hoveredIdx) : `Day ${hoveredIdx + 1}`} ·{' '}
            {getSessionText(Math.min(4, Math.max(0, levels[hoveredIdx])))}
          </span>
        ) : (
          <span className="text-on-surface-variant/70">Hover any square to inspect activity</span>
        )}
      </div>
    </div>
  );
}
