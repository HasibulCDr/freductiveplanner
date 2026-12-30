import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { SelectField, SelectOption } from '../ui/SelectField';
import { DatePickerField } from '../ui/DatePickerField';
import { useFocusflow } from '../../context/FocusflowContext';
import { Priority } from '../../types';

const PRIORITY_OPTIONS: SelectOption[] = [
  { value: 'High', label: 'High', dotClass: 'bg-error' },
  { value: 'Medium', label: 'Medium', dotClass: 'bg-warning' },
  { value: 'Low', label: 'Low', dotClass: 'bg-success' },
];

interface AddTaskModalProps {
  open: boolean;
  onClose: () => void;
  variant?: 'dashboard' | 'planner';
  defaultDate?: string;
  defaultTopPriority?: boolean;
}

export function AddTaskModal({
  open,
  onClose,
  variant = 'dashboard',
  defaultDate,
  defaultTopPriority = false,
}: AddTaskModalProps) {
  const { state, todayIso, addTask } = useFocusflow();
  const effectiveDefaultDate = defaultDate ?? todayIso;
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState(state.projects[0]?.id ?? 'proj-portfolio');
  const [goalId, setGoalId] = useState(() => {
    const initialProj = state.projects[0];
    return initialProj?.goalId || state.goals.find((g) => g.status === 'active')?.id || '';
  });
  const [priority, setPriority] = useState<Priority>('Medium');
  const [dueDate, setDueDate] = useState(effectiveDefaultDate);
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [isTopPriority, setIsTopPriority] = useState(false);
  const [isUnscheduled, setIsUnscheduled] = useState(false);

  const targetDateForPriority = dueDate || todayIso;
  const topPriorityCount = state.tasks.filter(
    (t) => t.isTopPriority && t.scheduledDay === targetDateForPriority
  ).length;
  const isTopPriorityLimitReached = topPriorityCount >= 3;

  const targetPriorityDateLabel =
    targetDateForPriority === todayIso
      ? 'today'
      : new Date(targetDateForPriority + 'T00:00:00').toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });

  useEffect(() => {
    if (open) {
      setDueDate(effectiveDefaultDate);
      const dayCount = state.tasks.filter(
        (t) => t.isTopPriority && t.scheduledDay === effectiveDefaultDate
      ).length;
      setIsTopPriority(Boolean(defaultTopPriority) && dayCount < 3);
      setIsUnscheduled(false);
      const currentProj = state.projects.find((p) => p.id === projectId) ?? state.projects[0];
      if (currentProj) {
        if (currentProj.id !== projectId) setProjectId(currentProj.id);
        const linkedGoalExists = state.goals.some((g) => g.id === currentProj.goalId);
        if (linkedGoalExists) {
          setGoalId(currentProj.goalId);
        }
      }
    }
  }, [open, effectiveDefaultDate, defaultTopPriority]);

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    const nextProject = state.projects.find((p) => p.id === nextProjectId);
    if (nextProject?.goalId && state.goals.some((g) => g.id === nextProject.goalId)) {
      setGoalId(nextProject.goalId);
    }
  };

  const handleGoalChange = (nextGoalId: string) => {
    setGoalId(nextGoalId);
    const linkedProjects = state.projects.filter((p) => p.goalId === nextGoalId);
    const currentStillMatches = linkedProjects.some((p) => p.id === projectId);
    if (!currentStillMatches) {
      setProjectId(linkedProjects[0]?.id ?? '');
    }
  };

  const projectOptions: SelectOption[] = state.projects.map((p) => ({
    value: p.id,
    label: p.name,
    icon: p.icon,
  }));

  const goalOptions: SelectOption[] = state.goals
    .filter((g) => g.status === 'active' || g.id === goalId)
    .map((g) => ({
      value: g.id,
      label: g.title,
      icon: g.icon,
    }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const isToday = dueDate === todayIso;
    addTask({
      title,
      projectId,
      goalId: variant === 'planner' ? goalId : undefined,
      priority,
      scheduledDay: isUnscheduled ? null : dueDate || todayIso,
      dueLabel: isUnscheduled ? 'Unscheduled' : undefined,
      duration: variant === 'planner' ? duration : undefined,
      notes: variant === 'planner' ? notes : undefined,
      isTodayDashboard: isUnscheduled ? false : variant === 'dashboard' || isToday,
      isTopPriority: !isUnscheduled && !isTopPriorityLimitReached && isTopPriority,
      showOnKanban: true,
    });
    setTitle('');
    setDuration('');
    setNotes('');
    setPriority('Medium');
    setIsTopPriority(false);
    setIsUnscheduled(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add task"
      subtitle={
        variant === 'planner'
          ? 'Plan a realistic task with optional duration and notes.'
          : 'Schedule a concrete step for today or this week.'
      }
      maxWidthClass={variant === 'planner' ? 'max-w-lg' : 'max-w-md'}
    >
      <form onSubmit={handleSubmit} className="py-4 flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">Task title</span>
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              variant === 'planner'
                ? 'e.g., Build responsive footer'
                : 'e.g., Refine hero section spacing'
            }
            className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
          />
        </label>

        {variant === 'dashboard' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Project</span>
              <SelectField
                value={projectId}
                onChange={setProjectId}
                options={projectOptions}
                ariaLabel="Project"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Priority</span>
              <SelectField
                value={priority}
                onChange={(val) => setPriority(val as Priority)}
                options={PRIORITY_OPTIONS}
                ariaLabel="Priority"
              />
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">Associated project</span>
                <SelectField
                  value={projectId}
                  onChange={handleProjectChange}
                  options={projectOptions}
                  placeholder="No linked project"
                  ariaLabel="Associated project"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">Associated goal</span>
                <SelectField
                  value={goalId}
                  onChange={handleGoalChange}
                  options={goalOptions}
                  placeholder="Select a goal"
                  ariaLabel="Associated goal"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                className={`flex flex-col gap-1 transition-opacity duration-state-change ${
                  isUnscheduled ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <span className="font-label text-label-md text-on-surface">Due date</span>
                <DatePickerField
                  value={dueDate}
                  onChange={setDueDate}
                  ariaLabel="Due date"
                  align="left"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">Priority</span>
                <SelectField
                  value={priority}
                  onChange={(val) => setPriority(val as Priority)}
                  options={PRIORITY_OPTIONS}
                  ariaLabel="Priority"
                />
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">Duration (opt.)</span>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="45 min"
                  className="w-full rounded-md border border-outline bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Notes</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any helpful links or context..."
                className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
              />
            </label>
          </>
        )}

        <div className="flex flex-col gap-2">
          <label
            className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors duration-state-change ${
              isTopPriorityLimitReached
                ? 'bg-surface-container border-outline text-on-surface-variant opacity-60 cursor-not-allowed'
                : isTopPriority
                  ? 'bg-primary-container border-on-primary cursor-pointer'
                  : 'bg-surface-container-low border-outline hover:bg-surface-container cursor-pointer'
            }`}
          >
            <div className="flex flex-col min-w-0">
              <span
                className={`font-label text-label-md ${
                  isTopPriority && !isTopPriorityLimitReached
                    ? 'text-on-primary-container'
                    : isTopPriorityLimitReached
                      ? 'text-on-surface-variant'
                      : 'text-on-surface'
                }`}
              >
                Top priority task
              </span>
              <span
                className={`text-label-sm ${
                  isTopPriority && !isTopPriorityLimitReached
                    ? 'text-on-primary-container/80'
                    : 'text-on-surface-variant'
                }`}
              >
                {isTopPriorityLimitReached
                  ? `Max 3 priorities reached for ${targetPriorityDateLabel}`
                  : `Include in ${targetPriorityDateLabel}'s Top 3 (${topPriorityCount}/3 used)`}
              </span>
            </div>
            <input
              type="checkbox"
              disabled={isTopPriorityLimitReached}
              checked={!isTopPriorityLimitReached && isTopPriority}
              onChange={(e) => {
                if (!isTopPriorityLimitReached) {
                  setIsTopPriority(e.target.checked);
                  if (e.target.checked) setIsUnscheduled(false);
                }
              }}
              className="checkbox-circle shrink-0 disabled:cursor-not-allowed"
            />
          </label>

          <label
            className={`flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors duration-state-change cursor-pointer ${
              isUnscheduled
                ? 'bg-secondary-container border-secondary'
                : 'bg-surface-container-low border-outline hover:bg-surface-container'
            }`}
          >
            <div className="flex flex-col min-w-0">
              <span
                className={`font-label text-label-md ${
                  isUnscheduled ? 'text-on-secondary-container' : 'text-on-surface'
                }`}
              >
                Unscheduled task
              </span>
              <span
                className={`text-label-sm ${
                  isUnscheduled ? 'text-on-secondary-container/80' : 'text-on-surface-variant'
                }`}
              >
                Save to Unscheduled tasks to drag onto a day later
              </span>
            </div>
            <input
              type="checkbox"
              checked={isUnscheduled}
              onChange={(e) => {
                setIsUnscheduled(e.target.checked);
                if (e.target.checked) setIsTopPriority(false);
              }}
              className="checkbox-circle shrink-0"
            />
          </label>
        </div>

        <footer className="flex items-center justify-end gap-3 pt-3 border-t border-outline">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
          >
            Save task
          </button>
        </footer>
      </form>
    </Modal>
  );
}
