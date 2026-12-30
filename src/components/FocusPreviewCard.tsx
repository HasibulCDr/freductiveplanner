import { useFocusflow } from '../context/FocusflowContext';
import { getLocalDateIso, parseLocalIso } from '../data/seed';

function formatFocusDuration(totalSeconds: number, showSecondsWhenShort = true): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;

  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return s > 0 && showSecondsWhenShort && m < 10 ? `${m}m ${s}s` : `${m}m`;
  if (s > 0) return `${s}s`;
  return '0m';
}

export function FocusPreviewCard() {
  const { state, todayIso, timer, liveFocusElapsedSeconds } = useFocusflow();

  const yesterdayDate = parseLocalIso(todayIso);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayIso = getLocalDateIso(yesterdayDate);

  const storedTodaySec = state.focusSecondsByDate?.[todayIso] ?? 0;
  const todayTotalSec = storedTodaySec + (timer.isRunning ? liveFocusElapsedSeconds : 0);
  const yesterdayTotalSec = state.focusSecondsByDate?.[yesterdayIso] ?? 0;

  const storedBestSec = state.focusBestSessionByDate?.[todayIso] ?? 0;
  const currentSessionSec = timer.isRunning
    ? Math.max(0, timer.durationSeconds - timer.remainingSeconds)
    : 0;
  const topSessionSec = Math.max(storedBestSec, currentSessionSec);
  const completedSessionsToday = state.focusSessionsByDate?.[todayIso] ?? 0;

  const diffSec = todayTotalSec - yesterdayTotalSec;
  const absDiffLabel = formatFocusDuration(Math.abs(diffSec), false);
  const maxBarSec = Math.max(todayTotalSec, yesterdayTotalSec, 1);
  const todayBarPct =
    todayTotalSec > 0 ? Math.max(4, Math.round((todayTotalSec / maxBarSec) * 100)) : 0;
  const yesterdayBarPct =
    yesterdayTotalSec > 0 ? Math.max(4, Math.round((yesterdayTotalSec / maxBarSec) * 100)) : 0;

  let badgeLabel = 'No sessions yet';
  let badgeIcon = 'schedule';
  let badgeClasses = 'bg-secondary-container text-on-secondary-container';
  let footerText = 'Start the timer above to log today\u2019s focus time.';

  if (todayTotalSec > 0 && yesterdayTotalSec === 0) {
    badgeLabel = timer.isRunning ? 'Live' : 'Active today';
    badgeIcon = timer.isRunning ? 'radio_button_checked' : 'trending_up';
    badgeClasses = 'bg-primary-container text-on-primary-container';
    footerText = 'Great start — your focus comparison with tomorrow is building.';
  } else if (yesterdayTotalSec > 0 && todayTotalSec > yesterdayTotalSec) {
    const label = absDiffLabel === '0m' ? '<1m' : absDiffLabel;
    badgeLabel = `+${label} vs yesterday`;
    badgeIcon = 'trending_up';
    badgeClasses = 'bg-success-container text-on-success-container';
    footerText = `You focused ${label} longer today than yesterday.`;
  } else if (yesterdayTotalSec > 0 && todayTotalSec < yesterdayTotalSec) {
    const label = absDiffLabel === '0m' ? '<1m' : absDiffLabel;
    badgeLabel = `-${label} vs yesterday`;
    badgeIcon = 'trending_down';
    badgeClasses = 'bg-warning-container text-on-warning-container';
    footerText = `${label} more to beat yesterday\u2019s focus time.`;
  } else if (todayTotalSec > 0 && todayTotalSec === yesterdayTotalSec) {
    badgeLabel = 'Same pace';
    badgeIcon = 'trending_flat';
    badgeClasses = 'bg-secondary-container text-on-secondary-container';
    footerText = 'You are matching yesterday\u2019s focus time.';
  } else if (timer.isRunning) {
    badgeLabel = 'Live';
    badgeIcon = 'radio_button_checked';
    badgeClasses = 'bg-primary-container text-on-primary-container';
    footerText = 'Tracking your active focus session in real time.';
  }

  return (
    <article className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex flex-col gap-4">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="material-symbols-outlined text-title-lg text-on-secondary-container shrink-0"
            aria-hidden="true"
          >
            insights
          </span>
          <h2 className="font-title text-title-lg text-on-surface truncate">Focus preview</h2>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 ${badgeClasses}`}
        >
          <span
            className={`material-symbols-outlined text-[14px] ${
              timer.isRunning && badgeLabel === 'Live' ? 'animate-pulse' : ''
            }`}
            aria-hidden="true"
          >
            {badgeIcon}
          </span>
          <span>{badgeLabel}</span>
        </span>
      </header>

      {/* Today's Hero Focus Stat */}
      <div className="flex items-end justify-between gap-3 bg-surface-container-low border border-outline rounded-lg p-3.5">
        <div className="min-w-0">
          <p className="text-label-sm text-on-surface-variant font-label">Focused today</p>
          <p className="font-display text-display-md text-on-surface tabular-nums leading-tight mt-0.5">
            {formatFocusDuration(todayTotalSec)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-label-sm text-on-surface-variant font-label">Top session</p>
          <p className="font-title text-title-md text-on-surface tabular-nums mt-0.5">
            {topSessionSec > 0 ? formatFocusDuration(topSessionSec) : '0m'}
          </p>
        </div>
      </div>

      {/* Today vs Yesterday Comparison Bars */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-body-sm">
            <span className="font-label text-label-md text-on-surface">Today</span>
            <span className="font-label text-label-md text-on-surface tabular-nums">
              {formatFocusDuration(todayTotalSec)}
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full bg-surface-container overflow-hidden"
            role="progressbar"
            aria-valuenow={todayBarPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Today's focus time comparison"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${todayBarPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-body-sm">
            <span className="font-label text-label-md text-on-surface-variant">Yesterday</span>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {formatFocusDuration(yesterdayTotalSec)}
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full bg-surface-container overflow-hidden"
            role="progressbar"
            aria-valuenow={yesterdayBarPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Yesterday's focus time comparison"
          >
            <div
              className="h-full rounded-full bg-secondary/60 transition-all duration-300"
              style={{ width: `${yesterdayBarPct}%` }}
            />
          </div>
        </div>
      </div>

      <footer className="flex items-center justify-between gap-2 pt-3 border-t border-outline">
        <p className="text-body-sm text-on-surface-variant">{footerText}</p>
        {completedSessionsToday > 0 && (
          <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm tabular-nums shrink-0">
            {completedSessionsToday} {completedSessionsToday === 1 ? 'session' : 'sessions'}
          </span>
        )}
      </footer>
    </article>
  );
}
