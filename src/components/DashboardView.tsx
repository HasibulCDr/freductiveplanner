import { useState } from 'react';
import { useFocusflow } from '../context/FocusflowContext';
import {
  ASSETS,
  formatShortDate,
  getGoalProgress,
  getGoalTimeLeft,
  getWeekRangeIso,
  parseLocalIso,
} from '../data/seed';
import { Heatmap } from './ui/Heatmap';
import { PriorityBadge } from './ui/PriorityBadge';
import { AddTaskModal } from './modals/AddTaskModal';

export function DashboardView() {
  const {
    state,
    todayIso,
    setActivePage,
    toggleTaskComplete,
    setSelectedProjectId,
    setPendingGoalDetailId,
  } = useFocusflow();
  const [addTaskOpen, setAddTaskOpen] = useState(false);

  const activeGoals = state.goals.filter((g) => g.status === 'active');
  const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0];
  const primaryGoalProgress = primaryGoal ? getGoalProgress(primaryGoal.milestones) : 0;
  const primaryGoalNextMilestone =
    primaryGoal?.milestones.find((m) => !m.completed)?.title ??
    (primaryGoal ? 'All milestones completed' : 'Choose a primary goal');
  const primaryGoalTimeLeft = primaryGoal ? getGoalTimeLeft(primaryGoal.targetDate) : 'No target date';
  const primaryGoalTargetLabel = primaryGoal
    ? `Target: ${formatShortDate(primaryGoal.targetDate)}`
    : 'No target set';
  const otherActiveGoals = activeGoals.filter((g) => g.id !== primaryGoal?.id).slice(0, 2);

  const todayTasks = state.tasks.filter((t) => t.isTodayDashboard);
  const remainingTodayCount = todayTasks.filter((t) => !t.completed).length;

  // Compute real weekly progress from the current real-life week (Mon–Sun)
  // including Today's tasks, Top 3 priorities, and any tasks completed this week.
  const { start: weekStart, end: weekEnd } = getWeekRangeIso(parseLocalIso(todayIso));
  const isInThisWeek = (iso?: string | null) =>
    Boolean(iso && iso >= weekStart && iso <= weekEnd);

  const weeklyTasks = state.tasks.filter(
    (t) =>
      isInThisWeek(t.scheduledDay) ||
      Boolean(t.isTodayDashboard) ||
      Boolean(t.isTopPriority) ||
      isInThisWeek(t.completedAt)
  );
  const weeklyDone = weeklyTasks.filter((t) => t.completed).length;
  const weeklyTotal = weeklyTasks.length;
  const weeklyPct = weeklyTotal > 0 ? Math.round((weeklyDone / weeklyTotal) * 100) : 0;
  const circumference = 2 * Math.PI * 40; // ~251.3
  const dashOffset =
    circumference * (1 - (weeklyTotal > 0 ? Math.min(1, weeklyDone / weeklyTotal) : 0));
  const remainingWeekly = Math.max(0, weeklyTotal - weeklyDone);

  const lastWeekDone = state.isFreshWorkspace ? 0 : 6;
  const weekDeltaPct =
    lastWeekDone > 0
      ? Math.round(((weeklyDone - lastWeekDone) / lastWeekDone) * 100)
      : weeklyDone > 0
        ? 100
        : 0;
  const weekTrendLabel =
    lastWeekDone === 0 && weeklyDone === 0
      ? 'Fresh week'
      : weekDeltaPct > 0
        ? `+${weekDeltaPct}% vs last week`
        : weekDeltaPct < 0
          ? `${weekDeltaPct}% vs last week`
          : 'Same as last week';
  const weekTrendIcon =
    lastWeekDone === 0 && weeklyDone === 0
      ? 'trending_flat'
      : weekDeltaPct > 0
        ? 'trending_up'
        : weekDeltaPct < 0
          ? 'trending_down'
          : 'trending_flat';
  const weekTrendClasses =
    lastWeekDone === 0 && weeklyDone === 0
      ? 'bg-secondary-container text-on-secondary-container'
      : weekDeltaPct > 0
        ? 'bg-success-container text-on-success-container'
        : weekDeltaPct < 0
          ? 'bg-warning-container text-on-warning-container'
          : 'bg-secondary-container text-on-secondary-container';

  const activeProjects = state.projects.filter((p) => p.status !== 'Completed').slice(0, 2);

  return (
    <>
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            {state.profile.name.trim() ? `Welcome, ${state.profile.name.trim()} 👋` : 'Welcome 👋'}
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-1">
            {state.profile.bio?.trim() || 'Small steps. Meaningful progress.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddTaskOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 active:scale-95 transition-transform duration-state-change self-start sm:self-auto shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Add task</span>
        </button>
      </section>

      {/* Upper Grid: Primary Focus & Today's Tasks */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Section 1: Primary Focus */}
        <article className="lg:col-span-7 bg-primary-container border border-outline rounded-xl p-6 flex flex-col gap-4 h-full">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-outline text-on-primary-container font-label text-label-md">
              <span className="material-symbols-outlined text-body-md icon-filled" aria-hidden="true">
                star
              </span>
              Primary focus
            </span>
            <span className="text-body-sm text-on-surface-variant font-label tabular-nums">
              {primaryGoalTargetLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-4">
              <img
                src={ASSETS.laptopFocus}
                alt="Portfolio website workspace illustration"
                className="w-full h-36 object-cover rounded-lg border border-outline"
              />
            </div>
            <div className="sm:col-span-8 flex flex-col gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-on-primary-container text-balance">
                  {primaryGoal?.title ?? 'Set a primary focus goal'}
                </h2>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-body-sm text-on-surface-variant">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="material-symbols-outlined text-body-lg text-on-secondary-container"
                      aria-hidden="true"
                    >
                      work
                    </span>
                    {primaryGoal?.category ?? 'Goals'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span
                      className="material-symbols-outlined text-body-lg text-on-surface-variant"
                      aria-hidden="true"
                    >
                      schedule
                    </span>
                    {primaryGoalTimeLeft}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-3 rounded-full bg-surface-container-lowest border border-outline overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-surface-enter"
                    style={{ width: `${primaryGoalProgress}%` }}
                  />
                </div>
                <span className="font-headline text-title-lg text-on-primary-container tabular-nums">
                  {primaryGoalProgress}%
                </span>
              </div>
            </div>
          </div>

          {otherActiveGoals.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {otherActiveGoals.map((goal) => {
                const progress = getGoalProgress(goal.milestones);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => {
                      setPendingGoalDetailId(goal.id);
                      setActivePage('goals');
                    }}
                    className="bg-surface-container-lowest/90 border border-outline hover:border-secondary rounded-lg p-3 text-left flex flex-col gap-2 transition-colors duration-state-change min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-secondary-container text-on-secondary-container shrink-0">
                          <span
                            className="material-symbols-outlined text-body-md"
                            aria-hidden="true"
                          >
                            {goal.icon}
                          </span>
                        </span>
                        <span className="font-label text-label-sm text-on-surface-variant truncate">
                          {goal.category}
                        </span>
                      </div>
                      <span className="font-headline text-label-md text-on-primary-container tabular-nums shrink-0">
                        {progress}%
                      </span>
                    </div>
                    <p className="font-title text-body-md font-semibold text-on-surface truncate">
                      {goal.title}
                    </p>
                    <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-surface-enter"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-auto bg-surface-container-lowest/90 border border-outline rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  chevron_right
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-label text-label-md text-on-secondary-container">
                  Next milestone
                </p>
                <p className="font-title text-title-md text-on-surface truncate">
                  {primaryGoalNextMilestone}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (primaryGoal) setPendingGoalDetailId(primaryGoal.id);
                setActivePage('goals');
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-on-surface text-surface-container-lowest font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change shrink-0"
            >
              <span>Continue goal</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </article>

        {/* Section 2: Today's Tasks */}
        <article className="lg:col-span-5 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <div className="flex flex-col gap-4">
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined text-title-lg text-on-secondary-container"
                  aria-hidden="true"
                >
                  calendar_today
                </span>
                <h2 className="font-title text-title-lg text-on-surface">Today&apos;s tasks</h2>
              </div>
              <span
                role="status"
                className="px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums"
              >
                {remainingTodayCount} {remainingTodayCount === 1 ? 'task left' : 'tasks left'}
              </span>
            </header>

            <ul className="flex flex-col gap-2.5">
              {todayTasks.map((task) => (
                <li key={task.id}>
                  <label className="flex items-center justify-between gap-3 p-3 rounded-md border border-outline hover:bg-surface-container-low cursor-pointer transition-colors duration-state-change">
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => toggleTaskComplete(task.id)}
                        className="checkbox-circle"
                      />
                      <span
                        className={`font-body text-body-md truncate ${
                          task.completed
                            ? 'line-through text-on-surface-variant'
                            : 'text-on-surface'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <PriorityBadge priority={task.priority} />
                  </label>
                </li>
              ))}
              {todayTasks.length === 0 && (
                <li className="p-4 rounded-md border border-dashed border-outline text-center text-body-sm text-on-surface-variant">
                  Fresh start for today. Add a task above—previous tasks stay saved in Planner.
                </li>
              )}
            </ul>
          </div>

          <footer className="pt-2 border-t border-outline flex items-center justify-between">
            <button
              type="button"
              onClick={() => setActivePage('planner')}
              className="inline-flex items-center gap-1.5 text-on-secondary-container font-label text-label-lg hover:underline"
            >
              <span>View planner</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </footer>
        </article>
      </section>

      {/* Middle Grid: Consistency Tracker, Weekly Progress, Active Projects */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
        {/* Section 3: Consistency Tracker */}
        <article className="lg:col-span-4 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <header className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-title-lg text-warning icon-filled"
                aria-hidden="true"
              >
                local_fire_department
              </span>
              <h2 className="font-title text-title-lg text-on-surface">Your consistency</h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
              18 active days this month
            </span>
          </header>

          <Heatmap levels={state.heatmapDashboard} showDayDates />

          <footer className="flex items-center justify-between text-label-sm text-on-surface-variant">
            <span>Completed work sessions</span>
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

        {/* Section 4: Weekly Progress */}
        <article className="lg:col-span-4 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <header className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-title-lg text-on-secondary-container"
              aria-hidden="true"
            >
              bar_chart
            </span>
            <h2 className="font-title text-title-lg text-on-surface">Weekly progress</h2>
          </header>

          <div className="flex items-center gap-5">
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="40" stroke="#F2F0FC" strokeWidth="10" fill="none" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#8ED629"
                  strokeWidth="10"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-headline text-title-lg text-on-surface tabular-nums">
                  {weeklyDone} / {weeklyTotal}
                </span>
                <span className="text-label-sm text-on-surface-variant">{weeklyPct}% done</span>
              </div>
            </div>
            <div>
              <p className="font-title text-title-md text-on-surface">
                {weeklyTotal === 0
                  ? 'No tasks planned'
                  : remainingWeekly === 0
                    ? 'All weekly tasks done!'
                    : "You're building momentum"}
              </p>
              <p className="text-body-sm text-on-surface-variant mt-1">
                {weeklyTotal === 0
                  ? 'Add a task to start tracking this week.'
                  : remainingWeekly === 0
                    ? `Completed all ${weeklyTotal} task${weeklyTotal === 1 ? '' : 's'} this week.`
                    : `${remainingWeekly} of ${weeklyTotal} task${weeklyTotal === 1 ? '' : 's'} remaining this week.`}
              </p>
            </div>
          </div>

          <footer
            title={`This week: ${weeklyDone} completed · Last week: ${lastWeekDone} completed`}
            className={`px-3.5 py-2 rounded-lg flex items-center justify-center gap-2 font-label text-label-md tabular-nums transition-colors duration-state-change ${weekTrendClasses}`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {weekTrendIcon}
            </span>
            <span>{weekTrendLabel}</span>
          </footer>
        </article>

        {/* Section 5: Active Projects */}
        <article className="lg:col-span-4 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <header className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-title-lg text-on-secondary-container icon-filled"
                aria-hidden="true"
              >
                folder
              </span>
              <h2 className="font-title text-title-lg text-on-surface">Active projects</h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('projects')}
              className="inline-flex items-center gap-1 text-on-secondary-container font-label text-label-md hover:underline"
            >
              <span>View all</span>
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </header>

          <div className="flex flex-col gap-3">
            {activeProjects.map((project) => {
              const completed = project.milestones.filter((m) => m.completed).length;
              const total = project.milestones.length;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(project.id);
                    setActivePage('projects');
                  }}
                  className="p-3.5 rounded-lg border border-outline hover:border-secondary transition-colors duration-state-change flex items-center gap-3.5 text-left w-full"
                >
                  <div
                    className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${
                      project.iconTone === 'primary'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-secondary-container text-on-secondary-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      {project.icon}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-title text-title-md text-on-surface truncate">
                        {project.name}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 ${
                          project.status === 'On track'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-secondary-container text-on-secondary-container'
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                    <p className="text-body-sm text-on-surface-variant tabular-nums mt-0.5">
                      {completed} / {total} milestones completed
                    </p>
                    <div className="w-full h-1.5 rounded-full bg-surface-container mt-2 overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </article>
      </section>

      {/* Section 6: Upcoming Milestone Banner */}
      <section className="bg-secondary-container border border-outline rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src={ASSETS.calendarMilestone}
            alt="Upcoming milestone calendar"
            className="w-14 h-14 rounded-lg object-cover border border-outline shrink-0"
          />
          <div>
            <span className="font-label text-label-md text-on-secondary-container">Up next</span>
            <div className="flex flex-wrap items-center gap-3 mt-0.5">
              <h2 className="font-headline text-headline-md text-on-surface">
                Publish first version
              </h2>
              <span className="inline-flex items-center gap-1.5 text-body-md text-on-surface-variant">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  event
                </span>
                Friday
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedProjectId('proj-portfolio');
            setActivePage('projects');
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-surface-container-lowest border border-outline text-on-surface font-label text-label-lg hover:bg-surface-container transition-colors duration-state-change self-start sm:self-auto shrink-0"
        >
          <span>View details</span>
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </section>

      <AddTaskModal open={addTaskOpen} onClose={() => setAddTaskOpen(false)} variant="dashboard" />
    </>
  );
}
