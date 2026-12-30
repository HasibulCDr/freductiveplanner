import React, { useState, useMemo } from 'react';
import { useFocusflow } from '../context/FocusflowContext';
import { formatShortDate, getGoalProgress, parseLocalIso } from '../data/seed';
import { Heatmap } from './ui/Heatmap';
import { Modal } from './ui/Modal';
import { SelectField } from './ui/SelectField';

type TimeRange = '7d' | '30d' | '90d' | 'year';
type ModalRangeFilter = 'all' | TimeRange;
type MilestoneSourceFilter = 'all' | 'Goal' | 'Project';

interface AchievedMilestone {
  id: string;
  title: string;
  sourceName: string;
  sourceType: 'Goal' | 'Project';
  dateLabel: string;
  sortTime: number;
  parsedDate: Date | null;
}

const RANGE_PHRASES: Record<TimeRange, string> = {
  '7d': 'last 7 days',
  '30d': 'last 30 days',
  '90d': 'last 90 days',
  year: 'this year',
};

function parseMilestoneDate(dateStr: string | undefined, todayIso: string): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = parseLocalIso(trimmed);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const today = parseLocalIso(todayIso);
  const currentYear = today.getFullYear();
  const parsed = new Date(`${trimmed}, ${currentYear}`);
  if (Number.isNaN(parsed.getTime())) return null;
  const normalized = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  // Handle previous-year month/day strings (e.g., Dec 28 viewed in early Jan)
  if (normalized.getTime() - today.getTime() > 2 * 86_400_000) {
    normalized.setFullYear(currentYear - 1);
  }
  return normalized;
}

function isDateInRange(date: Date | null, range: TimeRange, todayIso: string): boolean {
  if (!date) return false;
  const today = parseLocalIso(todayIso);
  const diffDays = Math.floor((today.getTime() - date.getTime()) / 86_400_000);
  if (range === '7d') return diffDays >= 0 && diffDays < 7;
  if (range === '30d') return diffDays >= 0 && diffDays < 30;
  if (range === '90d') return diffDays >= 0 && diffDays < 90;
  return date.getFullYear() === today.getFullYear() && diffDays >= 0;
}

const RANGE_LABELS: { id: TimeRange; label: string }[] = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'year', label: 'This year' },
];

const RANGE_STATS: Record<
  TimeRange,
  { tasks: number; activeDays: number; goals: number; milestones: number; badge: string; sub: string }
> = {
  '7d': {
    tasks: 8,
    activeDays: 5,
    goals: 3,
    milestones: 2,
    badge: '5 active days',
    sub: '8 tasks completed this week vs 6 last week',
  },
  '30d': {
    tasks: 48,
    activeDays: 18,
    goals: 3,
    milestones: 7,
    badge: '18 active days',
    sub: '8 tasks completed this week vs 6 last week',
  },
  '90d': {
    tasks: 132,
    activeDays: 54,
    goals: 5,
    milestones: 16,
    badge: '54 active days',
    sub: 'Averaging 11 tasks completed per week',
  },
  year: {
    tasks: 418,
    activeDays: 186,
    goals: 8,
    milestones: 34,
    badge: '186 active days',
    sub: 'Consistent momentum across 4 quarters',
  },
};

const WEEKLY_BARS: Record<TimeRange, { day: string; prev: number; curr: number }[]> = {
  '7d': [
    { day: 'Mon', prev: 35, curr: 70 },
    { day: 'Tue', prev: 50, curr: 85 },
    { day: 'Wed', prev: 35, curr: 50 },
    { day: 'Thu', prev: 60, curr: 90 },
    { day: 'Fri', prev: 45, curr: 65 },
    { day: 'Sat', prev: 20, curr: 35 },
    { day: 'Sun', prev: 15, curr: 25 },
  ],
  '30d': [
    { day: 'Mon', prev: 35, curr: 70 },
    { day: 'Tue', prev: 50, curr: 85 },
    { day: 'Wed', prev: 35, curr: 50 },
    { day: 'Thu', prev: 60, curr: 90 },
    { day: 'Fri', prev: 45, curr: 65 },
    { day: 'Sat', prev: 20, curr: 35 },
    { day: 'Sun', prev: 15, curr: 25 },
  ],
  '90d': [
    { day: 'Mon', prev: 50, curr: 78 },
    { day: 'Tue', prev: 62, curr: 88 },
    { day: 'Wed', prev: 48, curr: 68 },
    { day: 'Thu', prev: 55, curr: 82 },
    { day: 'Fri', prev: 40, curr: 60 },
    { day: 'Sat', prev: 30, curr: 42 },
    { day: 'Sun', prev: 22, curr: 30 },
  ],
  year: [
    { day: 'Mon', prev: 45, curr: 80 },
    { day: 'Tue', prev: 58, curr: 92 },
    { day: 'Wed', prev: 52, curr: 74 },
    { day: 'Thu', prev: 60, curr: 86 },
    { day: 'Fri', prev: 48, curr: 70 },
    { day: 'Sat', prev: 28, curr: 44 },
    { day: 'Sun', prev: 18, curr: 32 },
  ],
};

export function ProgressView() {
  const { state, todayIso, saveWeeklyReview, deleteWeeklyReview, applyRecoveryReset } =
    useFocusflow();
  const [range, setRange] = useState<TimeRange>('30d');
  const [reflection, setReflection] = useState('');
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [allMilestonesOpen, setAllMilestonesOpen] = useState(false);
  const [modalRange, setModalRange] = useState<ModalRangeFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<MilestoneSourceFilter>('all');

  // Recovery modal checklist state
  const [recoveryChecks, setRecoveryChecks] = useState<Record<string, boolean>>({
    'kb-3': true,
    'task-dash-2': true,
    'inbox-1': false,
  });
  const [nextPriorityTitle, setNextPriorityTitle] = useState('Finish homepage layout');

  const hasSavedReview = Boolean(state.weeklyReview.reflection.trim());

  const stats = useMemo(() => {
    if (!state.isFreshWorkspace) return RANGE_STATS[range];
    const completedTasksCount = state.tasks.filter((t) => t.completed).length;
    const activeDaysCount = state.heatmapProgress.filter((lvl) => lvl > 0).length;
    const progressedGoalsCount = state.goals.filter(
      (g) => g.status === 'active' && g.milestones.some((m) => m.completed)
    ).length;
    return {
      tasks: completedTasksCount,
      activeDays: activeDaysCount,
      goals: progressedGoalsCount,
      milestones: 0,
      badge: `${activeDaysCount} active ${activeDaysCount === 1 ? 'day' : 'days'}`,
      sub:
        completedTasksCount > 0
          ? `${completedTasksCount} ${completedTasksCount === 1 ? 'task' : 'tasks'} completed so far`
          : 'Complete tasks to build your weekly momentum',
    };
  }, [state.isFreshWorkspace, state.tasks, state.heatmapProgress, state.goals, range]);

  const bars = useMemo(() => {
    if (!state.isFreshWorkspace) return WEEKLY_BARS[range];
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
      day,
      prev: 0,
      curr: 0,
    }));
  }, [state.isFreshWorkspace, range]);

  const activeGoals = state.goals.filter((g) => g.status === 'active').slice(0, 3);

  const allCompletedMilestones = useMemo<AchievedMilestone[]>(() => {
    const seen = new Set<string>();
    const collected: AchievedMilestone[] = [];

    const pushMilestone = (
      id: string,
      title: string,
      sourceName: string,
      sourceType: 'Goal' | 'Project',
      completedDate?: string
    ) => {
      const dateLabel = completedDate ?? 'Completed';
      const dedupeKey = `${title.trim().toLowerCase()}|${dateLabel.trim().toLowerCase()}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      const parsedDate = parseMilestoneDate(completedDate, todayIso);
      collected.push({
        id,
        title,
        sourceName,
        sourceType,
        dateLabel,
        parsedDate,
        sortTime: parsedDate ? parsedDate.getTime() : 0,
      });
    };

    // Include project milestones first, then goal milestones (deduped when identical title + date)
    state.projects.forEach((p) => {
      p.milestones.forEach((m) => {
        if (m.completed) {
          pushMilestone(`p-${p.id}-${m.id}`, m.title, p.name, 'Project', m.completedDate);
        }
      });
    });

    state.goals.forEach((g) => {
      g.milestones.forEach((m) => {
        if (m.completed) {
          pushMilestone(`g-${g.id}-${m.id}`, m.title, g.title, 'Goal', m.completedDate);
        }
      });
    });

    return collected.sort((a, b) => b.sortTime - a.sortTime);
  }, [state.projects, state.goals, todayIso]);

  const completedMilestones = useMemo(
    () => allCompletedMilestones.filter((m) => isDateInRange(m.parsedDate, range, todayIso)),
    [allCompletedMilestones, range, todayIso]
  );

  const modalMilestones = useMemo(() => {
    return allCompletedMilestones.filter((m) => {
      if (sourceFilter !== 'all' && m.sourceType !== sourceFilter) return false;
      if (modalRange !== 'all' && !isDateInRange(m.parsedDate, modalRange, todayIso)) return false;
      return true;
    });
  }, [allCompletedMilestones, modalRange, sourceFilter, todayIso]);

  const handleSaveReview = () => {
    if (!reflection.trim()) return;
    saveWeeklyReview(reflection);
    setReflection('');
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const keepIds = Object.entries(recoveryChecks)
      .filter(([, checked]) => checked)
      .map(([id]) => id);
    const removeIds = Object.entries(recoveryChecks)
      .filter(([, checked]) => !checked)
      .map(([id]) => id);
    applyRecoveryReset(keepIds, removeIds, nextPriorityTitle);
    setRecoveryOpen(false);
  };

  const recoveryCandidates = [
    { id: 'kb-3', title: 'Finish homepage layout' },
    { id: 'task-dash-2', title: 'Study React hooks' },
    { id: 'inbox-1', title: 'Re-organize old bookmark folder' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
            Your Progress
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-1">
            See how far you&apos;ve come, not just how far you have to go.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Time range"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl lg:rounded-full bg-surface-container border border-outline self-start lg:self-auto"
        >
          {RANGE_LABELS.map((item) => (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={range === item.id}
              onClick={() => setRange(item.id)}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-md transition-colors ${
                range === item.id
                  ? 'bg-surface-container-lowest text-on-surface border border-outline'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Section 1: Progress Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              task_alt
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {stats.tasks}
            </p>
            <p className="text-body-sm text-on-surface-variant">Tasks completed</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              local_fire_department
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {stats.activeDays}
            </p>
            <p className="text-body-sm text-on-surface-variant">Active days</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              track_changes
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {stats.goals}
            </p>
            <p className="text-body-sm text-on-surface-variant">Goals progressed</p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              flag
            </span>
          </div>
          <div>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {completedMilestones.length}
            </p>
            <p className="text-body-sm text-on-surface-variant">Milestones completed</p>
          </div>
        </div>
      </section>

      {/* Section 2 & 3: Contribution Heatmap & Weekly Activity Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Contribution Heatmap */}
        <article className="lg:col-span-7 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-on-surface">
                Work sessions &amp; completed tasks
              </h2>
              <p className="text-body-sm text-on-surface-variant">
                Recorded completed work across the last 12 weeks
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              {stats.badge}
            </span>
          </header>

          <Heatmap levels={state.heatmapProgress} showDayDates />

          <footer className="flex items-center justify-between text-label-sm text-on-surface-variant">
            <span>Hover any cell to inspect date &amp; completed work</span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="w-3 h-3 rounded-sm bg-heatmap-0 inline-block" />
              <span className="w-3 h-3 rounded-sm bg-heatmap-1 inline-block" />
              <span className="w-3 h-3 rounded-sm bg-heatmap-2 inline-block" />
              <span className="w-3 h-3 rounded-sm bg-heatmap-3 inline-block" />
              <span className="w-3 h-3 rounded-sm bg-heatmap-4 inline-block" />
              <span>More</span>
            </div>
          </footer>
        </article>

        {/* Weekly Activity Chart */}
        <article className="lg:col-span-5 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-title text-title-lg text-on-surface">Weekly activity</h2>
              <p className="text-body-sm text-on-surface-variant">{stats.sub}</p>
            </div>
            <div className="flex items-center gap-3 text-label-sm text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" />
                This week
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block" />
                Last week
              </span>
            </div>
          </header>

          <div className="grid grid-cols-7 gap-3 items-end h-52 pt-4">
            {bars.map((bar) => (
              <div key={bar.day} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="flex items-end gap-1 w-full justify-center h-40 px-0.5">
                  <div
                    title={`${bar.day} last week: ${bar.prev}%`}
                    className="flex-1 max-w-6 bg-secondary rounded-t-md transition-all duration-300 hover:opacity-85"
                    style={{ height: `${bar.prev}%` }}
                  />
                  <div
                    title={`${bar.day} this week: ${bar.curr}%`}
                    className="flex-1 max-w-6 bg-primary rounded-t-md transition-all duration-300 hover:opacity-85"
                    style={{ height: `${bar.curr}%` }}
                  />
                </div>
                <span className="text-label-sm text-on-surface-variant">{bar.day}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Section 4 & 5: Goal Progress & Completed Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Your goals in motion */}
        <article className="lg:col-span-7 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col gap-4 h-full">
          <h2 className="font-title text-title-lg text-on-surface">Your goals in motion</h2>
          <div className="flex flex-col gap-3.5">
            {activeGoals.map((goal) => {
              const pct = getGoalProgress(goal.milestones);
              const done = goal.milestones.filter((m) => m.completed).length;
              return (
                <div
                  key={goal.id}
                  className="p-4 rounded-lg border border-outline bg-surface-container-low flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-title text-title-md text-on-surface">{goal.title}</h3>
                    <span className="font-headline text-title-md text-on-surface tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-body-sm text-on-surface-variant tabular-nums">
                    <span>
                      {done} / {goal.milestones.length} milestones completed
                    </span>
                    <span>Target: {formatShortDate(goal.targetDate)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Completed milestones */}
        <article className="lg:col-span-5 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <div className="flex flex-col gap-4 min-h-0 flex-1">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-title text-title-lg text-on-surface">Completed milestones</h2>
                <p className="text-body-sm text-on-surface-variant">
                  Achieved in the {RANGE_PHRASES[range]}
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums shrink-0">
                {completedMilestones.length}
              </span>
            </header>

            {completedMilestones.length === 0 ? (
              <div className="p-5 rounded-lg border border-dashed border-outline text-center text-body-sm text-on-surface-variant flex flex-col items-center gap-1.5">
                <span className="material-symbols-outlined text-title-lg text-on-surface-variant" aria-hidden="true">
                  flag
                </span>
                <span>No milestones achieved in the {RANGE_PHRASES[range]} yet.</span>
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5 max-h-[340px] overflow-y-auto no-scrollbar overscroll-contain">
                {completedMilestones.map((m) => (
                  <li
                    key={m.id}
                    className="p-3.5 rounded-lg border border-outline flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="material-symbols-outlined text-title-lg text-on-success-container icon-filled shrink-0"
                        aria-hidden="true"
                      >
                        check_circle
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-on-surface truncate">
                          {m.title}
                        </p>
                        <p className="text-body-sm text-on-surface-variant truncate">
                          {m.sourceName} · {m.dateLabel}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0">
                      Achieved
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <footer className="pt-3 border-t border-outline flex items-center justify-between gap-2">
            <span className="text-label-sm text-on-surface-variant tabular-nums">
              {allCompletedMilestones.length} achieved all time
            </span>
            <button
              type="button"
              onClick={() => {
                setModalRange('all');
                setSourceFilter('all');
                setAllMilestonesOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline bg-surface-container-low hover:bg-surface-container text-on-surface font-label text-label-sm transition-colors"
            >
              <span>View all milestones</span>
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </footer>
        </article>
      </section>

      {/* Section 6 & 7: Weekly Review & Recovery System */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Weekly Review */}
        <article className="lg:col-span-7 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col gap-4 h-full">
          <header className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">Your weekly review</h2>
              <p className="text-body-sm text-on-surface-variant mt-0.5">
                Reflect briefly to carry momentum into next week.
              </p>
            </div>
            {hasSavedReview && state.weeklyReview.savedAt && (
              <span className="text-label-sm text-on-success-container bg-success-container px-2.5 py-1 rounded-full shrink-0">
                Saved {state.weeklyReview.savedAt}
              </span>
            )}
          </header>

          {hasSavedReview ? (
            <div className="rounded-lg border border-outline bg-surface-container-low p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-secondary-container">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    edit_note
                  </span>
                  Saved review
                </span>
                <button
                  type="button"
                  onClick={deleteWeeklyReview}
                  aria-label="Delete weekly review"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-outline bg-surface-container-lowest text-on-surface-variant hover:text-error hover:border-error/40 hover:bg-error-container/30 font-label text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                    delete
                  </span>
                  <span>Delete</span>
                </button>
              </div>
              <p className="text-body-md text-on-surface whitespace-pre-wrap leading-relaxed">
                {state.weeklyReview.reflection}
              </p>
            </div>
          ) : (
            <ol className="flex flex-col gap-2 text-body-sm text-on-surface-variant list-decimal list-inside">
              <li>What did I accomplish this week?</li>
              <li>What did I plan but not complete?</li>
              <li>What prevented me from making progress?</li>
              <li>What should I improve next week?</li>
              <li>What is my most important next action?</li>
            </ol>
          )}

          <textarea
            rows={3}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder={
              hasSavedReview
                ? 'Write a new reflection to replace your saved review...'
                : 'Jot down your honest reflections for this week...'
            }
            className="w-full rounded-md border border-outline bg-surface-container-low px-3.5 py-2.5 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
          />

          <footer className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveReview}
              disabled={!reflection.trim()}
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              Save Review
            </button>
          </footer>
        </article>

        {/* Recovery System */}
        <article className="lg:col-span-5 bg-primary-container border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <div className="flex flex-col gap-2.5">
            <div className="inline-flex items-center gap-2 text-on-primary-container">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                refresh
              </span>
              <span className="font-label text-label-md">Recovery system</span>
            </div>
            <h2 className="font-headline text-headline-md text-on-primary-container text-balance">
              Fell behind? Let&apos;s get you back on track.
            </h2>
            <p className="text-body-md text-on-surface-variant text-pretty">
              You don&apos;t need to start over. You just need a manageable next step.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setRecoveryOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-on-surface text-surface-container-lowest font-label text-label-lg hover:opacity-90"
            >
              <span>Reset my plan</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </article>
      </section>

      {/* Recovery Modal */}
      <Modal
        open={recoveryOpen}
        onClose={() => setRecoveryOpen(false)}
        title="Reset your plan calmly"
        subtitle="Keep what still matters, let go of the rest, and pick one next step."
      >
        <form onSubmit={handleRecoverySubmit} className="py-4 flex flex-col gap-4">
          <div>
            <p className="font-label text-label-md text-on-surface mb-2">
              1. Select unfinished tasks that are still relevant
            </p>
            <div className="flex flex-col gap-2">
              {recoveryCandidates.map((item) => {
                const checked = Boolean(recoveryChecks[item.id]);
                return (
                  <label
                    key={item.id}
                    className="flex items-center gap-3 p-3 rounded-md border border-outline cursor-pointer hover:bg-surface-container-low"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setRecoveryChecks((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      className="checkbox-circle"
                    />
                    <span
                      className={`text-body-md flex-1 ${
                        checked ? 'text-on-surface' : 'text-on-surface-variant'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="text-label-sm text-on-surface-variant">
                      {checked ? 'Reschedule' : 'Remove'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">
              2. Choose one next priority
            </span>
            <SelectField
              value={nextPriorityTitle}
              onChange={setNextPriorityTitle}
              options={[
                { value: 'Finish homepage layout', label: 'Finish homepage layout', icon: 'star' },
                { value: 'Study React hooks', label: 'Study React hooks', icon: 'menu_book' },
              ]}
              ariaLabel="Choose one next priority"
            />
          </div>

          <footer className="flex items-center justify-end gap-3 pt-3 border-t border-outline">
            <button
              type="button"
              onClick={() => setRecoveryOpen(false)}
              className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg"
            >
              Resume your plan
            </button>
          </footer>
        </form>
      </Modal>

      {/* All Completed Milestones Modal */}
      <Modal
        open={allMilestonesOpen}
        onClose={() => setAllMilestonesOpen(false)}
        title="All completed milestones"
        subtitle="Every achieved milestone across your goals and projects."
      >
        <div className="py-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-surface-container border border-outline">
              {(
                [
                  { id: 'all', label: 'All time' },
                  { id: '7d', label: '7d' },
                  { id: '30d', label: '30d' },
                  { id: '90d', label: '90d' },
                  { id: 'year', label: 'Year' },
                ] as { id: ModalRangeFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setModalRange(item.id)}
                  className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors ${
                    modalRange === item.id
                      ? 'bg-surface-container-lowest text-on-surface border border-outline'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container border border-outline">
              {(['all', 'Goal', 'Project'] as MilestoneSourceFilter[]).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSourceFilter(src)}
                  className={`px-2.5 py-1 rounded-full font-label text-label-sm transition-colors ${
                    sourceFilter === src
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {src === 'all' ? 'All' : `${src}s`}
                </button>
              ))}
            </div>
          </div>

          {modalMilestones.length === 0 ? (
            <div className="p-8 rounded-lg border border-dashed border-outline text-center text-body-sm text-on-surface-variant">
              No completed milestones match this filter yet.
            </div>
          ) : (
            <ul className="flex flex-col gap-2.5 max-h-[55vh] overflow-y-auto no-scrollbar overscroll-contain">
              {modalMilestones.map((m) => (
                <li
                  key={m.id}
                  className="p-3.5 rounded-lg border border-outline bg-surface-container-low flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="material-symbols-outlined text-title-lg text-on-success-container icon-filled shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">
                        {m.title}
                      </p>
                      <p className="text-body-sm text-on-surface-variant truncate">
                        {m.sourceType} · {m.sourceName} · {m.dateLabel}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0">
                    Achieved
                  </span>
                </li>
              ))}
            </ul>
          )}

          <footer className="flex items-center justify-between gap-3 pt-3 border-t border-outline">
            <span className="text-label-sm text-on-surface-variant tabular-nums">
              Showing {modalMilestones.length} of {allCompletedMilestones.length} achieved
            </span>
            <button
              type="button"
              onClick={() => setAllMilestonesOpen(false)}
              className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md hover:opacity-90"
            >
              Close
            </button>
          </footer>
        </div>
      </Modal>
    </div>
  );
}
