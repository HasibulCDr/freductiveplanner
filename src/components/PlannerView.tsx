import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useFocusflow } from '../context/FocusflowContext';
import { getLocalDateIso, getWeekStartDate, parseLocalIso } from '../data/seed';
import { PriorityBadge } from './ui/PriorityBadge';
import { AddTaskModal } from './modals/AddTaskModal';
import { FocusTimerCard } from './FocusTimerCard';
import { FocusPreviewCard } from './FocusPreviewCard';
import { TimePickerField, formatTime12h } from './ui/TimePickerField';

type PlannerMode = 'daily' | 'weekly' | 'calendar';

interface DayMeta {
  iso: string;
  short: string;
  full: string;
  dayNum: number;
  isToday: boolean;
  inCurrentMonth?: boolean;
}

function buildWeekDays(weekOffset: number, todayIso: string): DayMeta[] {
  const base = getWeekStartDate(parseLocalIso(todayIso));
  base.setDate(base.getDate() + weekOffset * 7);
  const days: DayMeta[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const iso = getLocalDateIso(d);
    days.push({
      iso,
      short: d.toLocaleDateString('en-US', { weekday: 'short' }),
      full: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
      dayNum: d.getDate(),
      isToday: iso === todayIso,
    });
  }
  return days;
}

function getWeekOffsetFromToday(iso: string, todayIso: string): number {
  const todayMon = getWeekStartDate(parseLocalIso(todayIso));
  const targetMon = getWeekStartDate(parseLocalIso(iso));
  const diffDays = Math.round((targetMon.getTime() - todayMon.getTime()) / (1000 * 60 * 60 * 24));
  return Math.round(diffDays / 7);
}

export function PlannerView() {
  const {
    state,
    todayIso,
    toggleTaskComplete,
    scheduleTaskDay,
    addTimeBlock,
    deleteTimeBlock,
    toggleShowTimeBlocking,
  } = useFocusflow();

  const [mode, setMode] = useState<PlannerMode>('weekly');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(todayIso);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [addTaskDefaultPriority, setAddTaskDefaultPriority] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);
  const [dragOverInbox, setDragOverInbox] = useState(false);
  const prevTodayRef = useRef(todayIso);
  const prevWeekStartRef = useRef(getLocalDateIso(getWeekStartDate(parseLocalIso(todayIso))));

  useEffect(() => {
    const currentWeekStart = getLocalDateIso(getWeekStartDate(parseLocalIso(todayIso)));
    if (prevWeekStartRef.current !== currentWeekStart) {
      prevWeekStartRef.current = currentWeekStart;
      prevTodayRef.current = todayIso;
      setWeekOffset(0);
      setMonthOffset(0);
      setSelectedDay(todayIso);
      return;
    }
    if (prevTodayRef.current !== todayIso) {
      const oldToday = prevTodayRef.current;
      prevTodayRef.current = todayIso;
      setSelectedDay((curr) => (curr === oldToday ? todayIso : curr));
    }
  }, [todayIso]);

  // Add quick time block state
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [blockTitle, setBlockTitle] = useState('');
  const [blockStart, setBlockStart] = useState('16:00');
  const [blockEnd, setBlockEnd] = useState('17:00');
  const [blockError, setBlockError] = useState<string | null>(null);

  const weekDays = useMemo(() => buildWeekDays(weekOffset, todayIso), [weekOffset, todayIso]);

  const weekRangeLabel = useMemo(() => {
    const first = parseLocalIso(weekDays[0].iso);
    const last = parseLocalIso(weekDays[6].iso);
    const fLabel = first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const lLabel = last.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${fLabel} – ${lLabel}`;
  }, [weekDays]);

  const calendarMonthDate = useMemo(() => {
    const now = parseLocalIso(todayIso);
    return new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  }, [todayIso, monthOffset]);

  const calendarMonthLabel = useMemo(
    () =>
      calendarMonthDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    [calendarMonthDate]
  );

  const scheduledDaysToShow = weekDays; // All 7 days (Mon - Sun)
  const inboxTasks = state.tasks.filter((t) => t.scheduledDay === null && !t.completed);

  const selectedDayMeta = weekDays.find((d) => d.iso === selectedDay) ?? weekDays[0];
  const topPriorities = state.tasks
    .filter((t) => t.isTopPriority && t.scheduledDay === selectedDayMeta.iso)
    .slice(0, 3);
  const selectedDayTasks = state.tasks.filter((t) => t.scheduledDay === selectedDayMeta.iso);
  const dayTimeBlocks = state.timeBlocks.filter((tb) => tb.day === selectedDayMeta.iso);
  const selectedDayWeekday = parseLocalIso(selectedDayMeta.iso).toLocaleDateString('en-US', {
    weekday: 'long',
  });
  const prioritiesHeading = selectedDayMeta.isToday
    ? "Today's priorities"
    : `${selectedDayWeekday}'s priorities`;

  const handleDropOnDay = (dayIso: string, e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (id) scheduleTaskDay(id, dayIso);
    setDraggedTaskId(null);
    setDragOverDay(null);
    setDragOverInbox(false);
  };

  const handleDropOnInbox = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (id) scheduleTaskDay(id, null);
    setDraggedTaskId(null);
    setDragOverDay(null);
    setDragOverInbox(false);
  };

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) return;
    if (blockEnd <= blockStart) {
      setBlockError('End time must be after start time.');
      return;
    }
    setBlockError(null);
    addTimeBlock({
      title: blockTitle.trim(),
      startTime: blockStart,
      endTime: blockEnd,
      tone: state.timeBlocks.length % 2 === 0 ? 'primary' : 'secondary',
      status: 'Scheduled',
      day: selectedDayMeta.iso,
    });
    setBlockTitle('');
    setShowAddBlock(false);
  };

  // Real monthly calendar grid (Monday-first, 4–6 full weeks depending on the month)
  const calendarDays = useMemo(() => {
    const year = calendarMonthDate.getFullYear();
    const month = calendarMonthDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const totalCells = Math.ceil((startOffset + lastDay.getDate()) / 7) * 7;
    const start = new Date(year, month, 1 - startOffset);

    const arr: DayMeta[] = [];
    for (let i = 0; i < totalCells; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = getLocalDateIso(d);
      arr.push({
        iso,
        short: d.toLocaleDateString('en-US', { month: 'short' }),
        full: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
        dayNum: d.getDate(),
        isToday: iso === todayIso,
        inCurrentMonth: d.getMonth() === month,
      });
    }
    return arr;
  }, [calendarMonthDate, todayIso]);

  const shiftPeriod = (delta: number) => {
    if (mode === 'calendar') {
      setMonthOffset((m) => m + delta);
    } else {
      setWeekOffset((w) => w + delta);
      const curr = parseLocalIso(selectedDay);
      curr.setDate(curr.getDate() + delta * 7);
      setSelectedDay(getLocalDateIso(curr));
    }
  };

  const handleJumpToday = () => {
    setWeekOffset(0);
    setMonthOffset(0);
    setSelectedDay(todayIso);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
            Your Planner
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-1">
            Make time for the things that move you forward.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddTaskDefaultPriority(false);
            setAddTaskOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 active:scale-95 transition-transform duration-state-change self-start sm:self-auto shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span>Add task</span>
        </button>
      </section>

      {/* Section 1: View Switcher & Date Selector */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Planner views"
          className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container border border-outline self-start"
        >
          {(['daily', 'weekly', 'calendar'] as PlannerMode[]).map((tab) => (
            <button
              key={tab}
              role="tab"
              type="button"
              aria-selected={mode === tab}
              onClick={() => setMode(tab)}
              className={`px-4 py-1.5 rounded-full font-label text-label-md capitalize transition-colors ${
                mode === tab
                  ? 'bg-surface-container-lowest text-on-surface border border-outline'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => shiftPeriod(-1)}
            aria-label={mode === 'calendar' ? 'Previous month' : 'Previous week'}
            className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline flex items-center justify-center text-on-surface hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              chevron_left
            </span>
          </button>
          <span className="px-4 py-1.5 rounded-full bg-surface-container-lowest border border-outline font-label text-label-md text-on-surface tabular-nums min-w-[140px] text-center">
            {mode === 'calendar' ? calendarMonthLabel : weekRangeLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftPeriod(1)}
            aria-label={mode === 'calendar' ? 'Next month' : 'Next week'}
            className="w-9 h-9 rounded-full bg-surface-container-lowest border border-outline flex items-center justify-center text-on-surface hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              chevron_right
            </span>
          </button>
          <button
            type="button"
            onClick={handleJumpToday}
            className="px-3.5 py-1.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md hover:opacity-90"
          >
            Today
          </button>
        </div>
      </section>

      {/* Section 2: Weekly Overview 7-Day Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {weekDays.map((day) => {
          const dayTasks = state.tasks.filter((t) => t.scheduledDay === day.iso);
          const isSelected = selectedDay === day.iso;
          const hasMilestone = dayTasks.some((t) => t.isMilestone);
          const dotColor = day.isToday
            ? 'bg-success'
            : hasMilestone
              ? 'bg-primary'
              : dayTasks.length > 0
                ? 'bg-secondary'
                : 'bg-surface-container';
          return (
            <button
              key={day.iso}
              type="button"
              onClick={() => setSelectedDay(day.iso)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverDay(day.iso);
              }}
              onDragLeave={() => setDragOverDay((curr) => (curr === day.iso ? null : curr))}
              onDrop={(e) => handleDropOnDay(day.iso, e)}
              className={`rounded-lg p-3.5 flex flex-col items-start gap-1 text-left transition-colors duration-state-change border ${
                isSelected
                  ? 'bg-primary-container border-on-primary'
                  : dragOverDay === day.iso
                    ? 'bg-secondary-container/50 border-secondary'
                    : day.isToday
                      ? 'bg-surface-container-lowest border-success ring-1 ring-success/40 hover:border-secondary'
                      : 'bg-surface-container-lowest border-outline hover:border-secondary'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className={`font-label text-label-sm uppercase ${
                    isSelected ? 'text-on-primary-container' : 'text-on-surface-variant'
                  }`}
                >
                  {day.short}
                </span>
                <span className={`w-2 h-2 rounded-full ${dotColor}`} />
              </div>
              <span
                className={`font-headline text-headline-md tabular-nums ${
                  isSelected ? 'text-on-primary-container' : 'text-on-surface'
                }`}
              >
                {day.dayNum}
              </span>
              <span className="text-label-sm text-on-surface-variant tabular-nums">
                {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
              </span>
            </button>
          );
        })}
      </section>

      {/* Main Planner Workspace */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 flex flex-col gap-5">
          {mode === 'weekly' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
              {scheduledDaysToShow.map((day, idx) => {
                const dayTasks = state.tasks.filter((t) => t.scheduledDay === day.iso);
                const hasMilestone = dayTasks.some((t) => t.isMilestone);
                const isSunday = idx === 6;
                const isOver = dragOverDay === day.iso;
                const isSelected = selectedDay === day.iso;
                return (
                  <article
                    key={day.iso}
                    onClick={() => setSelectedDay(day.iso)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverDay(day.iso);
                    }}
                    onDragLeave={() => setDragOverDay((curr) => (curr === day.iso ? null : curr))}
                    onDrop={(e) => handleDropOnDay(day.iso, e)}
                    className={`bg-surface-container-lowest border rounded-xl p-4 flex flex-col gap-3 transition-colors cursor-pointer ${
                      isSunday ? 'md:col-span-2 lg:col-span-3' : ''
                    } ${
                      isOver
                        ? 'border-secondary bg-secondary-container/20'
                        : isSelected
                          ? 'border-secondary ring-1 ring-secondary/40'
                          : 'border-outline hover:border-secondary/60'
                    }`}
                  >
                    <header className="flex items-center justify-between gap-2 pb-2 border-b border-outline">
                      <span className="font-title text-title-md text-on-surface">{day.full}</span>
                      {day.isToday ? (
                        <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm shrink-0">
                          Today
                        </span>
                      ) : hasMilestone ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm shrink-0">
                          Milestone day
                        </span>
                      ) : (
                        <span className="text-label-sm text-on-surface-variant tabular-nums shrink-0">
                          {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
                        </span>
                      )}
                    </header>

                    <div
                      className={
                        isSunday
                          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                          : 'flex flex-col gap-3'
                      }
                    >
                      {dayTasks.map((task) => (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTaskId(task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverDay(null);
                            setDragOverInbox(false);
                          }}
                          className={`p-3 rounded-md border border-outline cursor-grab active:cursor-grabbing flex flex-col gap-1.5 ${
                            task.isMilestone ? 'bg-primary-container' : 'bg-surface-container-low'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-label-sm font-label ${
                                task.isMilestone
                                  ? 'text-on-primary-container'
                                  : 'text-on-secondary-container'
                              }`}
                            >
                              {task.isMilestone ? 'Milestone' : task.projectName}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleTaskComplete(task.id);
                              }}
                              aria-label={`Toggle ${task.title}`}
                              className="text-on-surface-variant hover:text-success"
                            >
                              <span
                                className={`material-symbols-outlined text-body-lg ${
                                  task.completed ? 'icon-filled text-on-success-container' : ''
                                }`}
                              >
                                {task.completed ? 'check_circle' : 'radio_button_unchecked'}
                              </span>
                            </button>
                          </div>
                          <p
                            className={`font-title text-title-md ${
                              task.completed
                                ? 'line-through text-on-surface-variant'
                                : task.isMilestone
                                  ? 'text-on-primary-container'
                                  : 'text-on-surface'
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="self-start">
                            <PriorityBadge priority={task.priority} />
                          </div>
                        </div>
                      ))}
                      {dayTasks.length === 0 && (
                        <div className="p-3 rounded-md border border-dashed border-outline text-center text-body-sm text-on-surface-variant">
                          Drop a task here
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {mode === 'daily' && (
            <article className="bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col gap-4">
              <header className="flex items-center justify-between pb-3 border-b border-outline">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    {selectedDayMeta.full}
                  </h2>
                  <p className="text-body-sm text-on-surface-variant">
                    {selectedDayTasks.length} scheduled task
                    {selectedDayTasks.length === 1 ? '' : 's'}
                  </p>
                </div>
                {selectedDayMeta.isToday && (
                  <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                    Today
                  </span>
                )}
              </header>
              <ul className="flex flex-col gap-2.5">
                {selectedDayTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-outline bg-surface-container-low"
                  >
                    <label className="flex items-center gap-3 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => toggleTaskComplete(task.id)}
                        className="checkbox-circle"
                      />
                      <div className="min-w-0">
                        <p
                          className={`font-title text-title-md truncate ${
                            task.completed
                              ? 'line-through text-on-surface-variant'
                              : 'text-on-surface'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-label-sm text-on-secondary-container">
                          {task.projectName}
                        </p>
                      </div>
                    </label>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={task.priority} />
                      <button
                        type="button"
                        onClick={() => scheduleTaskDay(task.id, null)}
                        title="Move to unscheduled inbox"
                        className="text-on-surface-variant hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-title-md">
                          move_to_inbox
                        </span>
                      </button>
                    </div>
                  </li>
                ))}
                {selectedDayTasks.length === 0 && (
                  <li className="p-6 text-center rounded-lg border border-dashed border-outline text-body-md text-on-surface-variant">
                    Nothing scheduled for {selectedDayMeta.full}. Add a task or drag one from your
                    inbox.
                  </li>
                )}
              </ul>
            </article>
          )}

          {mode === 'calendar' && (
            <article className="bg-surface-container-lowest border border-outline rounded-xl p-3 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 pb-1">
                <h2 className="font-title text-title-md sm:text-title-lg text-on-surface">
                  {calendarMonthLabel}
                </h2>
                <span className="text-label-sm text-on-surface-variant font-label">
                  Today:{' '}
                  {parseLocalIso(todayIso).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[11px] sm:text-label-sm text-on-surface-variant font-label">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-2">
                {calendarDays.map((day) => {
                  const count = state.tasks.filter((t) => t.scheduledDay === day.iso).length;
                  const active = selectedDay === day.iso;
                  const outsideMonth = day.inCurrentMonth === false;
                  return (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => {
                        setSelectedDay(day.iso);
                        setWeekOffset(getWeekOffsetFromToday(day.iso, todayIso));
                        setMode('daily');
                      }}
                      aria-label={`${day.full}${day.isToday ? ' (Today)' : ''}${
                        count > 0 ? `, ${count} ${count === 1 ? 'task' : 'tasks'}` : ''
                      }`}
                      className={`min-h-[56px] sm:h-20 rounded-lg border p-1.5 sm:p-2 flex flex-col items-start justify-between text-left transition-colors ${
                        day.isToday
                          ? 'bg-primary-container border-on-primary'
                          : active
                            ? 'bg-secondary-container/50 border-secondary'
                            : outsideMonth
                              ? 'bg-surface-container-lowest border-outline/60 text-on-surface-variant/60 hover:border-secondary'
                              : 'bg-surface-container-low border-outline hover:border-secondary'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full gap-1">
                        <span
                          className={`font-label text-label-sm tabular-nums ${
                            day.isToday
                              ? 'text-on-primary-container font-semibold'
                              : outsideMonth
                                ? 'text-on-surface-variant/60'
                                : 'text-on-surface'
                          }`}
                        >
                          {day.dayNum === 1 ? `${day.short} 1` : day.dayNum}
                        </span>
                        {day.isToday && (
                          <span className="hidden md:inline-block text-[10px] font-label text-on-primary-container">
                            Today
                          </span>
                        )}
                      </div>
                      {count > 0 && (
                        <>
                          <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-label tabular-nums">
                            {count} {count === 1 ? 'task' : 'tasks'}
                          </span>
                          <span
                            className="sm:hidden w-1.5 h-1.5 rounded-full bg-secondary self-end"
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </article>
          )}

          {/* Section 6: Optional Time Blocking */}
          <article className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-title-lg text-on-surface">
                  Time Blocking
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Reserve focus blocks for {selectedDayMeta.isToday ? 'today' : selectedDayMeta.full}{' '}
                  without rigid minute-by-minute pressure.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.profile.showTimeBlocking}
                  onChange={toggleShowTimeBlocking}
                  className="checkbox-circle"
                />
                <span className="font-label text-label-md text-on-surface">Show timeline</span>
              </label>
            </header>

            {state.profile.showTimeBlocking && (
              <div className="flex flex-col gap-2.5">
                {dayTimeBlocks.map((tb) => (
                  <div
                    key={tb.id}
                    className={`flex items-center gap-4 p-3 rounded-lg border border-outline ${
                      tb.tone === 'primary' ? 'bg-primary-container' : 'bg-secondary-container'
                    }`}
                  >
                    <span
                      className={`font-label text-label-md tabular-nums w-32 shrink-0 ${
                        tb.tone === 'primary'
                          ? 'text-on-primary-container'
                          : 'text-on-secondary-container'
                      }`}
                    >
                      {formatTime12h(tb.startTime)} – {formatTime12h(tb.endTime)}
                    </span>
                    <span
                      className={`font-title text-title-md flex-1 truncate ${
                        tb.tone === 'primary' ? 'text-on-primary-container' : 'text-on-surface'
                      }`}
                    >
                      {tb.title}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 ${
                        tb.status === 'In progress'
                          ? 'bg-secondary text-on-secondary-emphasis'
                          : tb.status === 'Done'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-surface-container-lowest text-on-surface'
                      }`}
                    >
                      {tb.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteTimeBlock(tb.id)}
                      aria-label={`Remove ${tb.title}`}
                      className="text-on-surface-variant hover:text-error"
                    >
                      <span className="material-symbols-outlined text-title-md">close</span>
                    </button>
                  </div>
                ))}

                {showAddBlock ? (
                  <form
                    onSubmit={handleAddBlock}
                    className="flex flex-col gap-3 p-3.5 rounded-lg border border-outline bg-surface-container-low"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-on-surface-variant">
                          Start time
                        </span>
                        <TimePickerField
                          value={blockStart}
                          onChange={(val) => {
                            setBlockStart(val);
                            setBlockError(null);
                          }}
                          ariaLabel="Start time"
                          align="left"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-on-surface-variant">
                          End time
                        </span>
                        <TimePickerField
                          value={blockEnd}
                          onChange={(val) => {
                            setBlockEnd(val);
                            setBlockError(null);
                          }}
                          ariaLabel="End time"
                          align="right"
                        />
                      </div>
                    </div>
                    {blockError && (
                      <p role="alert" className="text-body-sm text-error">
                        {blockError}
                      </p>
                    )}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        required
                        value={blockTitle}
                        onChange={(e) => setBlockTitle(e.target.value)}
                        placeholder="Focus block title..."
                        className="flex-1 min-w-0 rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddBlock(false);
                            setBlockError(null);
                          }}
                          className="px-3.5 py-2 rounded-full border border-outline bg-surface-container-lowest font-label text-label-sm text-on-surface hover:bg-surface-container"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-90"
                        >
                          Add block
                        </button>
                      </div>
                    </div>
                    <p className="flex items-center gap-1.5 text-label-sm text-on-surface-variant">
                      <span
                        className="material-symbols-outlined text-body-md text-on-secondary-container"
                        aria-hidden="true"
                      >
                        notifications_active
                      </span>
                      <span>
                        You&apos;ll get an alert when the start time and end time are reached.
                      </span>
                    </p>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAddBlock(true)}
                    className="self-start inline-flex items-center gap-1.5 text-on-secondary-container font-label text-label-sm hover:underline mt-1"
                  >
                    <span className="material-symbols-outlined text-body-md">add</span>
                    Add focus block
                  </button>
                )}
              </div>
            )}
          </article>
        </div>

        {/* Side Panels: Daily Priorities & Task Inbox */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* Section 5: Daily Priorities */}
          <article className="bg-surface-container-lowest border border-outline rounded-xl p-5 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-title text-title-lg text-on-surface truncate">
                  {prioritiesHeading}
                </h2>
                {!selectedDayMeta.isToday && (
                  <p className="text-label-sm text-on-surface-variant">{selectedDayMeta.full}</p>
                )}
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums shrink-0">
                {topPriorities.length}/3
              </span>
            </header>
            <ul className="flex flex-col gap-2.5">
              {topPriorities.map((task) => (
                <li key={task.id}>
                  <label className="flex items-center gap-3 p-3 rounded-md border border-outline hover:bg-surface-container-low cursor-pointer">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTaskComplete(task.id)}
                      className="checkbox-circle"
                    />
                    <span
                      className={`text-body-md flex-1 ${
                        task.completed
                          ? 'text-on-surface-variant line-through'
                          : 'text-on-surface'
                      }`}
                    >
                      {task.title}
                    </span>
                  </label>
                </li>
              ))}
              {topPriorities.length === 0 && (
                <li className="p-4 text-center rounded-md border border-dashed border-outline text-body-sm text-on-surface-variant">
                  No top priorities set for{' '}
                  {selectedDayMeta.isToday ? 'today' : selectedDayWeekday} yet.
                </li>
              )}
            </ul>
            {topPriorities.length < 3 && (
              <button
                type="button"
                onClick={() => {
                  setAddTaskDefaultPriority(true);
                  setAddTaskOpen(true);
                }}
                className="self-start inline-flex items-center gap-1.5 text-on-secondary-container font-label text-label-sm hover:underline"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  add
                </span>
                <span>
                  Add priority for {selectedDayMeta.isToday ? 'today' : selectedDayMeta.short}
                </span>
              </button>
            )}
          </article>

          {/* Section 4: Task Inbox (Unscheduled Tasks) */}
          <article
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragOverInbox) setDragOverInbox(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setDragOverInbox(false);
              }
            }}
            onDrop={handleDropOnInbox}
            className={`border rounded-xl p-5 flex flex-col gap-4 transition-colors ${
              dragOverInbox
                ? 'bg-secondary-container/30 border-secondary ring-1 ring-secondary/40'
                : 'bg-surface-container-low border-outline'
            }`}
          >
            <header className="flex items-center justify-between">
              <div>
                <h2 className="font-title text-title-lg text-on-surface">Unscheduled tasks</h2>
                <p className="text-body-sm text-on-surface-variant">
                  Drag to any day — or drop here to unschedule
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm tabular-nums">
                {inboxTasks.length}
              </span>
            </header>

            <ul className="flex flex-col gap-2.5">
              {inboxTasks.map((task) => (
                <li
                  key={task.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggedTaskId(task.id);
                    e.dataTransfer.setData('text/plain', task.id);
                  }}
                  onDragEnd={() => {
                    setDraggedTaskId(null);
                    setDragOverDay(null);
                    setDragOverInbox(false);
                  }}
                  className="p-3 rounded-md bg-surface-container-lowest border border-outline cursor-grab active:cursor-grabbing flex items-center justify-between gap-2 hover:border-secondary transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="material-symbols-outlined text-title-md text-on-surface-variant shrink-0"
                      aria-hidden="true"
                    >
                      drag_indicator
                    </span>
                    <span className="text-body-md text-on-surface truncate">{task.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PriorityBadge priority={task.priority} />
                    <button
                      type="button"
                      onClick={() => scheduleTaskDay(task.id, selectedDayMeta.iso)}
                      title={`Schedule for ${selectedDayMeta.short}`}
                      className="w-6 h-6 rounded-full hover:bg-secondary-container text-on-secondary-container flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">add</span>
                    </button>
                  </div>
                </li>
              ))}
              {inboxTasks.length === 0 && (
                <li className="p-4 text-center rounded-md border border-dashed border-outline text-body-sm text-on-surface-variant">
                  Inbox zero — everything is scheduled.
                </li>
              )}
            </ul>
          </article>

          {/* Focus Timer */}
          <FocusTimerCard />

          {/* Focus Preview (Today vs Yesterday) */}
          <FocusPreviewCard />
        </div>
      </section>

      <AddTaskModal
        open={addTaskOpen}
        onClose={() => {
          setAddTaskOpen(false);
          setAddTaskDefaultPriority(false);
        }}
        variant="planner"
        defaultDate={selectedDayMeta.iso}
        defaultTopPriority={addTaskDefaultPriority}
      />
    </div>
  );
}
