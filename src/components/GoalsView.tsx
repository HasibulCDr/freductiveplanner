import React, { useState, useRef, useEffect } from 'react';
import { useFocusflow } from '../context/FocusflowContext';
import { formatShortDate, getGoalProgress } from '../data/seed';
import { Modal } from './ui/Modal';
import { SelectField, SelectOption } from './ui/SelectField';
import { DatePickerField } from './ui/DatePickerField';

const GOAL_CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'Career & Skills', label: 'Career & Skills', icon: 'code' },
  { value: 'Growth', label: 'Growth', icon: 'campaign' },
  { value: 'Side Project', label: 'Side Project', icon: 'rocket_launch' },
  { value: 'Health & Habits', label: 'Health & Habits', icon: 'self_improvement' },
  { value: 'Creative', label: 'Creative', icon: 'palette' },
];

export function GoalsView() {
  const {
    state,
    setActivePage,
    addGoal,
    updateGoal,
    setPrimaryGoal,
    updateGoalStatus,
    toggleGoalMilestone,
    deleteGoal,
    pendingGoalDetailId,
    setPendingGoalDetailId,
    setSelectedProjectId,
  } = useFocusflow();

  const [createOpen, setCreateOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Create / Edit Goal form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Career & Skills');
  const [targetDate, setTargetDate] = useState('2027-03-30');
  const [whyItMatters, setWhyItMatters] = useState('');
  const [milestonesText, setMilestonesText] = useState('');
  const [placement, setPlacement] = useState<'primary' | 'active' | 'later' | 'completed'>('later');

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (pendingGoalDetailId && state.goals.some((g) => g.id === pendingGoalDetailId)) {
      setDetailGoalId(pendingGoalDetailId);
      setPendingGoalDetailId(null);
    }
  }, [pendingGoalDetailId, state.goals, setPendingGoalDetailId]);

  const activeGoals = state.goals.filter((g) => g.status === 'active');
  const holdGoals = state.goals.filter((g) => g.status === 'hold');
  const completedGoals = state.goals.filter((g) => g.status === 'completed');
  const editingGoal = editingGoalId ? state.goals.find((g) => g.id === editingGoalId) : null;
  const otherActiveCount = activeGoals.filter((g) => g.id !== editingGoalId).length;
  const isActiveLimitReached = otherActiveCount >= 3;

  const primaryGoal = activeGoals.find((g) => g.isPrimary) ?? activeGoals[0];
  const detailGoal = detailGoalId ? state.goals.find((g) => g.id === detailGoalId) : null;

  const closeGoalModal = () => {
    setCreateOpen(false);
    setEditingGoalId(null);
  };

  const openCreateModal = () => {
    setEditingGoalId(null);
    setTitle('');
    setDescription('');
    setCategory('Career & Skills');
    setTargetDate('2027-03-30');
    setWhyItMatters('');
    setMilestonesText('');
    setPlacement(activeGoals.length < 3 ? 'active' : 'later');
    setCreateOpen(true);
  };

  const openEditModal = (goalId: string) => {
    const target = state.goals.find((g) => g.id === goalId);
    if (!target) return;
    setOpenMenuId(null);
    setDetailGoalId(null);
    setEditingGoalId(target.id);
    setTitle(target.title);
    setDescription(target.description);
    setCategory(target.category);
    setTargetDate(target.targetDate);
    setWhyItMatters(target.whyItMatters ?? '');
    setMilestonesText(target.milestones.map((m) => m.title).join(', '));
    setPlacement(
      target.isPrimary
        ? 'primary'
        : target.status === 'hold'
          ? 'later'
          : target.status === 'completed'
            ? 'completed'
            : 'active'
    );
    setCreateOpen(true);
  };

  const handleGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const effectivePlacement =
      placement === 'active' && isActiveLimitReached ? 'later' : placement;
    const payload = {
      title,
      description,
      category,
      targetDate,
      whyItMatters,
      milestonesText,
      isPrimary: effectivePlacement === 'primary',
      status:
        effectivePlacement === 'later'
          ? ('hold' as const)
          : effectivePlacement === 'completed'
            ? ('completed' as const)
            : ('active' as const),
    };
    if (editingGoalId) {
      updateGoal(editingGoalId, payload);
    } else {
      addGoal(payload);
    }
    setTitle('');
    setDescription('');
    setCategory('Career & Skills');
    setTargetDate('2027-03-30');
    setWhyItMatters('');
    setMilestonesText('');
    setPlacement(activeGoals.length + (effectivePlacement === 'later' || effectivePlacement === 'completed' ? 0 : 1) < 3 ? 'active' : 'later');
    closeGoalModal();
  };

  return (
    <div className="flex flex-col gap-7">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
            Your Goals
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-1">
            Give your ambitions direction. Focus on what matters.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 active:scale-95 transition-transform duration-state-change self-start sm:self-auto shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Create goal</span>
        </button>
      </section>

      {/* Section 1: Goal Overview */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest border border-outline rounded-lg p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              bolt
            </span>
          </div>
          <div>
            <p className="text-body-sm text-on-surface-variant">Active goals</p>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {activeGoals.length}
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline rounded-lg p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              check_circle
            </span>
          </div>
          <div>
            <p className="text-body-sm text-on-surface-variant">Completed goals</p>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {completedGoals.length}
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline rounded-lg p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              pause_circle
            </span>
          </div>
          <div>
            <p className="text-body-sm text-on-surface-variant">Goals on hold</p>
            <p className="font-headline text-headline-md text-on-surface tabular-nums">
              {holdGoals.length}
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Primary Focus Goal */}
      {primaryGoal && (() => {
        const pct = getGoalProgress(primaryGoal.milestones);
        const completedCount = primaryGoal.milestones.filter((m) => m.completed).length;
        const nextMilestone = primaryGoal.milestones.find((m) => !m.completed)?.title ?? 'All milestones completed';
        return (
          <section>
            <article className="bg-primary-container border border-outline rounded-xl p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest border border-outline text-on-primary-container font-label text-label-md">
                    <span className="material-symbols-outlined text-body-md icon-filled" aria-hidden="true">
                      star
                    </span>
                    Primary Focus
                  </span>
                  <span className="px-3 py-1 rounded-full bg-surface-container-lowest border border-outline text-on-surface-variant font-label text-label-sm">
                    {primaryGoal.category}
                  </span>
                </div>
                <span className="text-body-sm text-on-surface-variant tabular-nums">
                  Target: {formatShortDate(primaryGoal.targetDate)}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 flex flex-col gap-3">
                  <h2 className="font-headline text-headline-lg text-on-primary-container">
                    {primaryGoal.title}
                  </h2>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-3 rounded-full bg-surface-container-lowest border border-outline overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-headline text-title-lg text-on-primary-container tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <p className="text-body-md text-on-surface-variant tabular-nums">
                    {completedCount} / {primaryGoal.milestones.length} milestones completed
                  </p>
                </div>

                <div className="lg:col-span-5 bg-surface-container-lowest/90 border border-outline rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-label text-label-md text-on-secondary-container">
                      Next milestone
                    </p>
                    <p className="font-title text-title-md text-on-surface mt-0.5">
                      {nextMilestone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(primaryGoal.id)}
                      aria-label="Edit primary goal"
                      title="Edit goal"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline bg-surface-container-lowest text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors duration-state-change"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        edit
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailGoalId(primaryGoal.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-on-surface text-surface-container-lowest font-label text-label-lg hover:opacity-90 shrink-0"
                    >
                      <span>View goal</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </section>
        );
      })()}

      {/* Section 3: Active Goals */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-headline-md text-on-surface">Active goals</h2>
          <span className="text-body-sm text-on-surface-variant">
            Recommended max: 3 active goals
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {activeGoals.map((goal) => {
            const pct = getGoalProgress(goal.milestones);
            const completedCount = goal.milestones.filter((m) => m.completed).length;
            const isMenuOpen = openMenuId === goal.id;
            return (
              <article
                key={goal.id}
                className="relative bg-surface-container-lowest border border-outline rounded-xl p-5 flex flex-col justify-between gap-4 h-full hover:border-secondary transition-colors duration-state-change"
              >
                <div className="flex flex-col gap-3">
                  <header className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailGoalId(goal.id)}
                      className="flex items-center gap-3 text-left min-w-0"
                    >
                      <div
                        className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${
                          goal.isPrimary
                            ? 'bg-primary-container text-on-primary-container'
                            : 'bg-secondary-container text-on-secondary-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                          {goal.icon}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-label-sm text-on-secondary-container font-label">
                          {goal.category}
                        </span>
                        <h3 className="font-title text-title-md text-on-surface truncate">
                          {goal.title}
                        </h3>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal.id)}
                        aria-label={`Edit ${goal.title}`}
                        title="Edit goal"
                        className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
                      >
                        <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <div className="relative" ref={isMenuOpen ? menuRef : undefined}>
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(isMenuOpen ? null : goal.id)}
                          aria-label="Goal options"
                          className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            more_horiz
                          </span>
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 mt-1 w-44 rounded-lg bg-surface-container-lowest border border-outline shadow-lg p-1.5 z-30">
                            <button
                              type="button"
                              onClick={() => openEditModal(goal.id)}
                              className="w-full text-left px-3 py-1.5 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                            >
                              Edit goal
                            </button>
                            {!goal.isPrimary && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPrimaryGoal(goal.id);
                                  setOpenMenuId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                              >
                                Set as primary
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => {
                              updateGoalStatus(goal.id, 'completed');
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                          >
                            Mark completed
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateGoalStatus(goal.id, 'hold');
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                          >
                            Move to Later
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteGoal(goal.id);
                              setOpenMenuId(null);
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-md text-body-sm text-error hover:bg-error-container/50"
                          >
                            Delete goal
                          </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </header>

                  <div className="flex items-center justify-between text-body-sm text-on-surface-variant tabular-nums">
                    <span>Progress</span>
                    <span className="font-label text-label-md text-on-surface">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <footer className="pt-3 border-t border-outline flex items-center justify-between text-body-sm text-on-surface-variant tabular-nums">
                  <span>
                    {completedCount} / {goal.milestones.length} milestones
                  </span>
                  <span>{formatShortDate(goal.targetDate)}</span>
                </footer>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 4: Goal Parking Lot */}
      <section className="bg-surface-container-low border border-outline rounded-xl p-6 flex flex-col gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">
            Later — Your ideas aren&apos;t going anywhere.
          </h2>
          <p className="text-body-md text-on-surface-variant mt-1">
            Keep your other ambitions here until you&apos;re ready to focus on them.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {holdGoals.map((goal) => (
            <div
              key={goal.id}
              className="bg-surface-container-lowest border border-outline rounded-lg p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="material-symbols-outlined text-title-md text-on-secondary-container shrink-0"
                    aria-hidden="true"
                  >
                    {goal.icon}
                  </span>
                  <h3 className="font-title text-title-md text-on-surface">{goal.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => openEditModal(goal.id)}
                  aria-label={`Edit ${goal.title}`}
                  title="Edit goal"
                  className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change shrink-0"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    edit
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => updateGoalStatus(goal.id, 'active')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm hover:opacity-90 self-start"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  arrow_upward
                </span>
                <span>Move to Active</span>
              </button>
            </div>
          ))}
          {holdGoals.length === 0 && (
            <p className="text-body-sm text-on-surface-variant col-span-full">
              All parked ambitions have been moved to Active or Completed.
            </p>
          )}
        </div>
      </section>

      {/* Section 5: Completed Goals (Collapsible) */}
      <details className="bg-surface-container-lowest border border-outline rounded-xl p-5 group">
        <summary className="flex items-center justify-between cursor-pointer list-none">
          <div className="flex items-center gap-2.5">
            <span
              className="material-symbols-outlined text-title-lg text-on-success-container"
              aria-hidden="true"
            >
              verified
            </span>
            <span className="font-title text-title-lg text-on-surface">
              Completed goals ({completedGoals.length})
            </span>
          </div>
          <span
            className="material-symbols-outlined text-title-lg text-on-surface-variant transition-transform group-open:rotate-180"
            aria-hidden="true"
          >
            expand_more
          </span>
        </summary>
        <div className="mt-4 pt-4 border-t border-outline grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {completedGoals.map((goal) => (
            <div
              key={goal.id}
              className="p-3.5 rounded-lg bg-surface-container-low border border-outline flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface truncate">{goal.title}</p>
                <p className="text-body-sm text-on-surface-variant">
                  {goal.completedDateLabel ?? `Achieved ${formatShortDate(goal.targetDate)}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(goal.id)}
                  aria-label={`Edit ${goal.title}`}
                  title="Edit goal"
                  className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    edit
                  </span>
                </button>
                <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0">
                  Completed
                </span>
              </div>
            </div>
          ))}
        </div>
      </details>

      {/* Goal Detail & Milestone Modal */}
      <Modal
        open={Boolean(detailGoal)}
        onClose={() => setDetailGoalId(null)}
        title={detailGoal?.title ?? ''}
        subtitle={detailGoal ? `${detailGoal.category} · Target ${formatShortDate(detailGoal.targetDate)}` : ''}
      >
        {detailGoal && (
          <div className="py-4 flex flex-col gap-4">
            <p className="text-body-md text-on-surface-variant">{detailGoal.description}</p>
            {detailGoal.whyItMatters && (
              <div className="p-3.5 rounded-lg bg-primary-container border border-outline">
                <p className="font-label text-label-sm text-on-primary-container">
                  Why this matters
                </p>
                <p className="text-body-sm text-on-primary-container mt-0.5">
                  {detailGoal.whyItMatters}
                </p>
              </div>
            )}
            <div>
              <h3 className="font-title text-title-md text-on-surface mb-2">Milestones</h3>
              <ul className="flex flex-col gap-2">
                {detailGoal.milestones.map((m) => (
                  <li key={m.id}>
                    <label className="flex items-center gap-3 p-3 rounded-md border border-outline hover:bg-surface-container-low cursor-pointer">
                      <input
                        type="checkbox"
                        checked={m.completed}
                        onChange={() => toggleGoalMilestone(detailGoal.id, m.id)}
                        className="checkbox-circle"
                      />
                      <span
                        className={`text-body-md flex-1 ${
                          m.completed ? 'line-through text-on-surface-variant' : 'text-on-surface'
                        }`}
                      >
                        {m.title}
                      </span>
                      {m.completedDate && (
                        <span className="text-label-sm text-on-surface-variant">
                          {m.completedDate}
                        </span>
                      )}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
            <footer className="flex items-center justify-between pt-3 border-t border-outline">
              <button
                type="button"
                onClick={() => {
                  const relatedProject = state.projects.find((p) => p.goalId === detailGoal.id);
                  if (relatedProject) setSelectedProjectId(relatedProject.id);
                  setDetailGoalId(null);
                  setActivePage('projects');
                }}
                className="text-on-secondary-container font-label text-label-md hover:underline"
              >
                Open related projects →
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(detailGoal.id)}
                  className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container"
                >
                  Edit goal
                </button>
                <button
                  type="button"
                  onClick={() => setDetailGoalId(null)}
                  className="px-5 py-2 rounded-full bg-on-surface text-surface-container-lowest font-label text-label-lg"
                >
                  Done
                </button>
              </div>
            </footer>
          </div>
        )}
      </Modal>

      {/* Create / Edit Goal Modal */}
      <Modal
        open={createOpen}
        onClose={closeGoalModal}
        title={editingGoal ? 'Edit goal' : 'Create a new goal'}
        subtitle={
          editingGoal
            ? 'Adjust your goal details, placement, or milestones anytime.'
            : 'Turn an ambition into a clear, achievable milestone plan.'
        }
      >
        <form onSubmit={handleGoalSubmit} className="py-4 flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Goal title</span>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ship my first SaaS micro-product"
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Description</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does success look like?"
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Category</span>
              <SelectField
                value={category}
                onChange={setCategory}
                options={GOAL_CATEGORY_OPTIONS}
                ariaLabel="Category"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Target completion date
              </span>
              <DatePickerField
                value={targetDate}
                onChange={setTargetDate}
                ariaLabel="Target completion date"
              />
            </div>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Why this goal matters</span>
            <input
              type="text"
              value={whyItMatters}
              onChange={(e) => setWhyItMatters(e.target.value)}
              placeholder="Keep your motivation front and center"
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Optional milestones</span>
            <input
              type="text"
              value={milestonesText}
              onChange={(e) => setMilestonesText(e.target.value)}
              placeholder="e.g., Wireframes, Prototype, Beta Launch"
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <div className="flex flex-col gap-2">
            <label
              className={`flex items-center justify-between p-3 rounded-lg border border-outline cursor-pointer transition-colors duration-state-change ${
                placement === 'primary'
                  ? 'bg-primary-container border-primary'
                  : 'bg-primary-container/60 hover:bg-primary-container'
              }`}
            >
              <span className="font-label text-label-md text-on-primary-container">
                Set as primary focus
              </span>
              <input
                type="checkbox"
                checked={placement === 'primary'}
                onChange={() => setPlacement('primary')}
                className="checkbox-circle"
              />
            </label>

            <label
              className={`flex items-center justify-between p-3 rounded-lg border border-outline transition-colors duration-state-change ${
                isActiveLimitReached
                  ? 'bg-surface-container text-on-surface-variant opacity-60 cursor-not-allowed'
                  : placement === 'active'
                    ? 'bg-secondary-container border-secondary cursor-pointer'
                    : 'bg-surface-container-low hover:bg-surface-container cursor-pointer'
              }`}
            >
              <div className="flex flex-col">
                <span className="font-label text-label-md text-on-surface">Active goals</span>
                {isActiveLimitReached && (
                  <span className="text-label-sm text-on-surface-variant">
                    Max 3 active goals reached (including primary)
                  </span>
                )}
              </div>
              <input
                type="checkbox"
                disabled={isActiveLimitReached}
                checked={!isActiveLimitReached && placement === 'active'}
                onChange={() => {
                  if (!isActiveLimitReached) setPlacement('active');
                }}
                className="checkbox-circle disabled:cursor-not-allowed"
              />
            </label>

            <label
              className={`flex items-center justify-between p-3 rounded-lg border border-outline cursor-pointer transition-colors duration-state-change ${
                placement === 'later'
                  ? 'bg-secondary-container border-secondary'
                  : 'bg-surface-container-low hover:bg-surface-container'
              }`}
            >
              <span className="font-label text-label-md text-on-surface">Later</span>
              <input
                type="checkbox"
                checked={placement === 'later'}
                onChange={() => setPlacement('later')}
                className="checkbox-circle"
              />
            </label>
            {editingGoal?.status === 'completed' && (
              <label
                className={`flex items-center justify-between p-3 rounded-lg border border-outline cursor-pointer transition-colors duration-state-change ${
                  placement === 'completed'
                    ? 'bg-success-container border-success'
                    : 'bg-surface-container-low hover:bg-surface-container'
                }`}
              >
                <span className="font-label text-label-md text-on-surface">Completed</span>
                <input
                  type="checkbox"
                  checked={placement === 'completed'}
                  onChange={() => setPlacement('completed')}
                  className="checkbox-circle"
                />
              </label>
            )}
          </div>
          <footer className="flex items-center justify-end gap-3 pt-3 border-t border-outline">
            <button
              type="button"
              onClick={closeGoalModal}
              className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
            >
              {editingGoal ? 'Save changes' : 'Save goal'}
            </button>
          </footer>
        </form>
      </Modal>
    </div>
  );
}
