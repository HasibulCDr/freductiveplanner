import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  AppState,
  Goal,
  GoalStatus,
  KanbanColumn,
  NavPage,
  NotificationItem,
  Priority,
  Project,
  ProjectStatus,
  Task,
  TimeBlock,
} from '../types';
import { SEED_STATE, getLocalDateIso, getWeekRangeIso } from '../data/seed';
import { formatTime12h } from '../components/ui/TimePickerField';

const STORAGE_KEY = 'focusflow_state_v1';

export interface TimerState {
  label: string;
  durationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  hasFinished: boolean;
}

export interface TimerAlert {
  id: string;
  title: string;
  description: string;
  kind?: 'timer' | 'timeblock-start' | 'timeblock-end';
  timeBlockTitle?: string;
  remainingSeconds?: number;
}

function getTimeBlockBoundsMs(
  dayIso: string,
  startTime: string,
  endTime: string
): { startMs: number; endMs: number } | null {
  const dateParts = dayIso.split('-').map(Number);
  const startParts = startTime.split(':').map(Number);
  const endParts = endTime.split(':').map(Number);
  if (
    dateParts.length !== 3 ||
    startParts.length !== 2 ||
    endParts.length !== 2 ||
    dateParts.some(Number.isNaN) ||
    startParts.some(Number.isNaN) ||
    endParts.some(Number.isNaN)
  ) {
    return null;
  }
  const [y, m, d] = dateParts;
  const startMs = new Date(y, m - 1, d, startParts[0], startParts[1], 0, 0).getTime();
  const endMs = new Date(y, m - 1, d, endParts[0], endParts[1], 0, 0).getTime();
  return { startMs, endMs };
}

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 gentle triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  } catch {
    // Audio playback may be blocked until user interaction
  }
}

function formatDurationLabel(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0 && s > 0) return `${m}m ${s}s`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

interface NewTaskInput {
  title: string;
  projectId: string;
  goalId?: string;
  priority: Priority;
  scheduledDay?: string | null;
  dueLabel?: string;
  duration?: string;
  notes?: string;
  column?: KanbanColumn;
  isTodayDashboard?: boolean;
  showOnKanban?: boolean;
  isTopPriority?: boolean;
}

interface NewGoalInput {
  title: string;
  description: string;
  category: string;
  targetDate: string;
  whyItMatters?: string;
  milestonesText?: string;
  isPrimary?: boolean;
  status?: GoalStatus;
}

interface NewProjectInput {
  name: string;
  goalId: string;
  targetDate: string;
  description: string;
  milestones?: Array<string | { id?: string; title: string; completed?: boolean }>;
  milestonesText?: string;
  status?: ProjectStatus;
}

interface FocusflowContextValue {
  state: AppState;
  todayIso: string;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Tasks
  addTask: (input: NewTaskInput) => void;
  toggleTaskComplete: (taskId: string) => void;
  moveTaskColumn: (taskId: string, column: KanbanColumn) => void;
  scheduleTaskDay: (taskId: string, day: string | null) => void;
  deleteTask: (taskId: string) => void;
  setTopPriorityTask: (taskTitle: string) => void;

  // Goals
  addGoal: (input: NewGoalInput) => void;
  updateGoal: (goalId: string, input: NewGoalInput) => void;
  setPrimaryGoal: (goalId: string) => void;
  updateGoalStatus: (goalId: string, status: GoalStatus) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  deleteGoal: (goalId: string) => void;
  pendingGoalDetailId: string | null;
  setPendingGoalDetailId: (goalId: string | null) => void;

  // Projects
  addProject: (input: NewProjectInput) => void;
  updateProject: (projectId: string, input: NewProjectInput) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  deleteProject: (projectId: string) => void;
  setSelectedProjectId: (projectId: string) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  updateProjectNextAction: (projectId: string, nextAction: string) => void;

  // Time Blocks
  addTimeBlock: (block: Omit<TimeBlock, 'id'>) => void;
  deleteTimeBlock: (id: string) => void;
  toggleShowTimeBlocking: () => void;

  // Review, Notifications, Settings
  saveWeeklyReview: (reflection: string) => void;
  deleteWeeklyReview: () => void;
  markAllNotificationsRead: () => void;
  updateProfile: (updates: Partial<AppState['profile']>) => void;
  applyRecoveryReset: (keepIds: string[], removeIds: string[], nextPriorityTitle: string) => void;
  resetDemoData: () => void;

  // Focus Timer
  timer: TimerState;
  liveFocusElapsedSeconds: number;
  timerAlert: TimerAlert | null;
  dismissTimerAlert: () => void;
  setTimerDuration: (seconds: number, label?: string) => void;
  setTimerLabel: (label: string) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
}

const FocusflowContext = createContext<FocusflowContextValue | null>(null);

function loadInitialState(): AppState {
  const todayIso = getLocalDateIso();
  const currentWeekStart = getWeekRangeIso().start;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...SEED_STATE,
        lastTodayResetDate: todayIso,
        lastWeeklyResetWeekStart: currentWeekStart,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const lastReset = parsed.lastTodayResetDate;
    const isNewDay = Boolean(lastReset && lastReset !== todayIso);
    const lastWeekReset = parsed.lastWeeklyResetWeekStart;
    const isNewWeek = Boolean(lastWeekReset && lastWeekReset !== currentWeekStart);
    const loadedTasks = parsed.tasks ?? SEED_STATE.tasks;
    const nextTasks =
      isNewDay || isNewWeek
        ? loadedTasks.map((t) => {
            let updated = t;
            if (isNewDay && updated.isTodayDashboard) {
              updated = { ...updated, isTodayDashboard: false };
            }
            if (
              isNewDay &&
              updated.isTopPriority &&
              (!updated.scheduledDay || updated.scheduledDay < todayIso)
            ) {
              updated = { ...updated, isTopPriority: false };
            }
            if (
              isNewWeek &&
              updated.isTopPriority &&
              (!updated.scheduledDay || updated.scheduledDay < currentWeekStart)
            ) {
              updated = { ...updated, isTopPriority: false };
            }
            return updated;
          })
        : loadedTasks;
    return {
      ...SEED_STATE,
      ...parsed,
      tasks: nextTasks,
      lastTodayResetDate: todayIso,
      lastWeeklyResetWeekStart: currentWeekStart,
      heatmapDashboard:
        Array.isArray(parsed.heatmapDashboard) && parsed.heatmapDashboard.length >= 84
          ? parsed.heatmapDashboard
          : SEED_STATE.heatmapDashboard,
      heatmapProgress:
        Array.isArray(parsed.heatmapProgress) && parsed.heatmapProgress.length >= 84
          ? parsed.heatmapProgress
          : SEED_STATE.heatmapProgress,
      profile: { ...SEED_STATE.profile, ...(parsed.profile ?? {}) },
      weeklyReview: { ...SEED_STATE.weeklyReview, ...(parsed.weeklyReview ?? {}) },
    };
  } catch {
    return {
      ...SEED_STATE,
      lastTodayResetDate: todayIso,
      lastWeeklyResetWeekStart: currentWeekStart,
    };
  }
}

export function FocusflowProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [todayIso, setTodayIso] = useState<string>(() => getLocalDateIso());
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [pendingGoalDetailId, setPendingGoalDetailId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [timer, setTimer] = useState<TimerState>({
    label: 'Focus session',
    durationSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    isRunning: false,
    hasFinished: false,
  });
  const [timerAlert, setTimerAlert] = useState<TimerAlert | null>(null);
  const [liveFocusElapsedSeconds, setLiveFocusElapsedSeconds] = useState(0);
  const endTimeRef = useRef<number | null>(null);
  const timerRef = useRef<TimerState>(timer);
  useEffect(() => {
    timerRef.current = timer;
  }, [timer]);
  const completedHandledRef = useRef<boolean>(false);
  const sessionRunStartMsRef = useRef<number | null>(null);
  const sessionRunCapSecRef = useRef<number>(0);
  const sessionAccumulatedSecRef = useRef<number>(0);
  const notifiedTimeBlockKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const lastResetDateRef = useRef<string | undefined>(state.lastTodayResetDate);
  const lastResetWeekRef = useRef<string | undefined>(state.lastWeeklyResetWeekStart);

  useEffect(() => {
    lastResetDateRef.current = state.lastTodayResetDate;
  }, [state.lastTodayResetDate]);

  useEffect(() => {
    lastResetWeekRef.current = state.lastWeeklyResetWeekStart;
  }, [state.lastWeeklyResetWeekStart]);

  // Automatically refresh Dashboard's Today's tasks each new local day
  // and refresh the Weekly Planner each new week (Monday) while keeping all past tasks intact.
  useEffect(() => {
    const checkPeriodRollover = () => {
      const currentIso = getLocalDateIso();
      const currentWeekStart = getWeekRangeIso().start;
      setTodayIso((prev) => (prev === currentIso ? prev : currentIso));

      const isNewDay = lastResetDateRef.current !== currentIso;
      const isNewWeek = lastResetWeekRef.current !== currentWeekStart;
      if (!isNewDay && !isNewWeek) return;

      lastResetDateRef.current = currentIso;
      lastResetWeekRef.current = currentWeekStart;

      setState((prev) => {
        const dayChanged = prev.lastTodayResetDate !== currentIso;
        const weekChanged = prev.lastWeeklyResetWeekStart !== currentWeekStart;
        if (!dayChanged && !weekChanged) return prev;
        return {
          ...prev,
          lastTodayResetDate: currentIso,
          lastWeeklyResetWeekStart: currentWeekStart,
          tasks: prev.tasks.map((t) => {
            let updated = t;
            if (dayChanged && updated.isTodayDashboard) {
              updated = { ...updated, isTodayDashboard: false };
            }
            if (
              dayChanged &&
              updated.isTopPriority &&
              (!updated.scheduledDay || updated.scheduledDay < currentIso)
            ) {
              updated = { ...updated, isTopPriority: false };
            }
            if (
              weekChanged &&
              updated.isTopPriority &&
              (!updated.scheduledDay || updated.scheduledDay < currentWeekStart)
            ) {
              updated = { ...updated, isTopPriority: false };
            }
            return updated;
          }),
        };
      });

      if (isNewWeek) {
        showToast('New week — Planner refreshed for a fresh start. Previous tasks are saved.');
      } else {
        showToast("New day — Today's tasks and priorities refreshed. Previous tasks stay in Planner.");
      }
    };

    const interval = window.setInterval(checkPeriodRollover, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkPeriodRollover();
    };
    window.addEventListener('focus', checkPeriodRollover);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', checkPeriodRollover);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [showToast]);

  useEffect(() => {
    if (!toastMessage) return;
    const timerId = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timerId);
  }, [toastMessage]);

  const flushFocusElapsed = useCallback((isComplete = false, resetSession = false) => {
    const startedAt = sessionRunStartMsRef.current;
    let deltaSec = 0;
    if (startedAt !== null) {
      const rawElapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
      deltaSec = isComplete
        ? sessionRunCapSecRef.current
        : Math.min(sessionRunCapSecRef.current, rawElapsed);
      sessionRunStartMsRef.current = null;
      sessionRunCapSecRef.current = 0;
    }

    const totalSessionSec = sessionAccumulatedSecRef.current + deltaSec;
    if (resetSession || isComplete) {
      sessionAccumulatedSecRef.current = 0;
    } else {
      sessionAccumulatedSecRef.current = totalSessionSec;
    }
    setLiveFocusElapsedSeconds(0);

    if (deltaSec <= 0 && !isComplete) return;
    const key = getLocalDateIso();
    setState((prev) => {
      const prevSeconds = prev.focusSecondsByDate?.[key] ?? 0;
      const prevBest = prev.focusBestSessionByDate?.[key] ?? 0;
      const prevCount = prev.focusSessionsByDate?.[key] ?? 0;
      return {
        ...prev,
        focusSecondsByDate: {
          ...(prev.focusSecondsByDate ?? {}),
          [key]: prevSeconds + deltaSec,
        },
        focusBestSessionByDate: {
          ...(prev.focusBestSessionByDate ?? {}),
          [key]: Math.max(prevBest, totalSessionSec),
        },
        focusSessionsByDate: isComplete
          ? {
              ...(prev.focusSessionsByDate ?? {}),
              [key]: prevCount + 1,
            }
          : prev.focusSessionsByDate,
      };
    });
  }, []);

  useEffect(() => {
    if (!timer.isRunning) return;

    const tick = () => {
      if (endTimeRef.current === null) return;
      const msLeft = endTimeRef.current - Date.now();
      const nextSeconds = Math.max(0, Math.ceil(msLeft / 1000));

      if (nextSeconds <= 0) {
        if (completedHandledRef.current) return;
        completedHandledRef.current = true;
        endTimeRef.current = null;
        flushFocusElapsed(true, true);
        setTimer((prev) => ({
          ...prev,
          remainingSeconds: 0,
          isRunning: false,
          hasFinished: true,
        }));
        const label = timer.label.trim() || 'Focus session';
        const desc = `${label} (${formatDurationLabel(timer.durationSeconds)}) is complete.`;
        const notif: NotificationItem = {
          id: `n-timer-${Date.now()}`,
          title: 'Timer finished',
          description: desc,
          time: 'Just now',
          read: false,
          page: 'planner',
        };
        setState((prev) => {
          const bump = (arr: number[]) =>
            arr.map((v, i) => (i === arr.length - 1 ? Math.min(4, v + 1) : v));
          return {
            ...prev,
            notifications: [notif, ...prev.notifications],
            heatmapDashboard: bump(prev.heatmapDashboard),
            heatmapProgress: bump(prev.heatmapProgress),
          };
        });
        setTimerAlert({
          id: notif.id,
          title: 'Timer finished!',
          description: desc,
        });
        playCompletionChime();
        return;
      }

      if (sessionRunStartMsRef.current !== null) {
        const liveElapsed = Math.min(
          sessionRunCapSecRef.current,
          Math.max(0, Math.floor((Date.now() - sessionRunStartMsRef.current) / 1000))
        );
        setLiveFocusElapsedSeconds((prev) => (prev === liveElapsed ? prev : liveElapsed));
      }

      setTimer((prev) =>
        prev.remainingSeconds === nextSeconds ? prev : { ...prev, remainingSeconds: nextSeconds }
      );
    };

    const interval = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(interval);
  }, [timer.isRunning, timer.label, timer.durationSeconds, flushFocusElapsed]);

  const dismissTimerAlert = useCallback(() => {
    setTimerAlert(null);
  }, []);

  // Exact real-life start & end notifications for time blocks (matching Focus Timer alerts)
  const timeBlocksRef = useRef<TimeBlock[]>(state.timeBlocks);
  useEffect(() => {
    timeBlocksRef.current = state.timeBlocks;
  }, [state.timeBlocks]);

  useEffect(() => {
    let nextExactTimeout: number | null = null;

    const scheduleExactCheck = () => {
      if (nextExactTimeout !== null) {
        window.clearTimeout(nextExactTimeout);
        nextExactTimeout = null;
      }
      const nowMs = Date.now();
      let earliestUpcomingMs = Infinity;

      for (const tb of timeBlocksRef.current) {
        const bounds = getTimeBlockBoundsMs(tb.day, tb.startTime, tb.endTime);
        if (!bounds) continue;
        if (!tb.startNotified && bounds.startMs > nowMs && bounds.startMs < earliestUpcomingMs) {
          earliestUpcomingMs = bounds.startMs;
        }
        if (!tb.endNotified && bounds.endMs > nowMs && bounds.endMs < earliestUpcomingMs) {
          earliestUpcomingMs = bounds.endMs;
        }
      }

      if (Number.isFinite(earliestUpcomingMs)) {
        const delayMs = Math.min(60_000, Math.max(50, earliestUpcomingMs - nowMs + 20));
        nextExactTimeout = window.setTimeout(() => {
          checkTimeBlocks();
        }, delayMs);
      }
    };

    const checkTimeBlocks = () => {
      const nowMs = Date.now();
      const blocks = timeBlocksRef.current;
      const updates = new Map<
        string,
        Partial<Pick<TimeBlock, 'status' | 'startNotified' | 'endNotified'>>
      >();
      const newNotifications: NotificationItem[] = [];
      let latestAlert: TimerAlert | null = null;
      let shouldChime = false;

      for (const tb of blocks) {
        if (tb.startNotified && tb.endNotified) continue;
        const bounds = getTimeBlockBoundsMs(tb.day, tb.startTime, tb.endTime);
        if (!bounds || bounds.endMs <= bounds.startMs) continue;

        const startKey = `${tb.id}:start:${tb.day}:${tb.startTime}`;
        const endKey = `${tb.id}:end:${tb.day}:${tb.endTime}`;
        const timeRange = `${formatTime12h(tb.startTime)} – ${formatTime12h(tb.endTime)}`;

        // End time reached
        if (nowMs >= bounds.endMs && !tb.endNotified && !notifiedTimeBlockKeysRef.current.has(endKey)) {
          notifiedTimeBlockKeysRef.current.add(endKey);
          notifiedTimeBlockKeysRef.current.add(startKey);
          updates.set(tb.id, {
            status: 'Done',
            startNotified: true,
            endNotified: true,
          });

          // Only fire pop-up/chime if within 15 minutes of actual end time so stale blocks don't spam
          if (nowMs <= bounds.endMs + 15 * 60_000) {
            const notif: NotificationItem = {
              id: `n-tb-end-${tb.id}-${nowMs}`,
              title: 'Focus block ended',
              description: `${tb.title} (${timeRange}) has finished.`,
              time: 'Just now',
              read: false,
              page: 'planner',
            };
            newNotifications.push(notif);
            latestAlert = {
              id: notif.id,
              title: 'Focus block ended!',
              description: notif.description,
              kind: 'timeblock-end',
              timeBlockTitle: tb.title,
            };
            shouldChime = true;
          }
          continue;
        }

        // Start time reached (and block is still active before end time)
        if (
          nowMs >= bounds.startMs &&
          nowMs < bounds.endMs &&
          !tb.startNotified &&
          !notifiedTimeBlockKeysRef.current.has(startKey)
        ) {
          notifiedTimeBlockKeysRef.current.add(startKey);
          updates.set(tb.id, {
            status: 'In progress',
            startNotified: true,
          });

          const notif: NotificationItem = {
            id: `n-tb-start-${tb.id}-${nowMs}`,
            title: 'Focus block started',
            description: `${tb.title} (${timeRange}) is starting now.`,
            time: 'Just now',
            read: false,
            page: 'planner',
          };
          newNotifications.push(notif);
          latestAlert = {
            id: notif.id,
            title: 'Focus block started!',
            description: notif.description,
            kind: 'timeblock-start',
            timeBlockTitle: tb.title,
            remainingSeconds: Math.max(60, Math.round((bounds.endMs - nowMs) / 1000)),
          };
          shouldChime = true;
        }
      }

      if (updates.size > 0 || newNotifications.length > 0) {
        setState((prev) => ({
          ...prev,
          timeBlocks: prev.timeBlocks.map((tb) => {
            const patch = updates.get(tb.id);
            return patch ? { ...tb, ...patch } : tb;
          }),
          notifications:
            newNotifications.length > 0
              ? [...newNotifications, ...prev.notifications]
              : prev.notifications,
        }));
      }

      if (latestAlert) {
        setTimerAlert(latestAlert);
      }
      if (shouldChime) {
        playCompletionChime();
      }

      scheduleExactCheck();
    };

    checkTimeBlocks();
    const interval = window.setInterval(checkTimeBlocks, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkTimeBlocks();
    };
    window.addEventListener('focus', checkTimeBlocks);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      if (nextExactTimeout !== null) window.clearTimeout(nextExactTimeout);
      window.removeEventListener('focus', checkTimeBlocks);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [state.timeBlocks]);

  const setTimerDuration = useCallback(
    (seconds: number, label?: string) => {
      flushFocusElapsed(false, true);
      const clamped = Math.max(1, Math.min(12 * 3600, Math.round(seconds)));
      endTimeRef.current = null;
      completedHandledRef.current = false;
      setTimer((prev) => ({
        ...prev,
        label: label !== undefined ? label : prev.label,
        durationSeconds: clamped,
        remainingSeconds: clamped,
        isRunning: false,
        hasFinished: false,
      }));
    },
    [flushFocusElapsed]
  );

  const setTimerLabel = useCallback((label: string) => {
    setTimer((prev) => ({ ...prev, label }));
  }, []);

  const startTimer = useCallback(() => {
    setLiveFocusElapsedSeconds(0);
    setTimer((prev) => {
      const startSeconds = prev.remainingSeconds > 0 ? prev.remainingSeconds : prev.durationSeconds;
      if (prev.hasFinished || prev.remainingSeconds === 0) {
        sessionAccumulatedSecRef.current = 0;
      }
      completedHandledRef.current = false;
      endTimeRef.current = Date.now() + startSeconds * 1000;
      sessionRunStartMsRef.current = Date.now();
      sessionRunCapSecRef.current = startSeconds;
      return {
        ...prev,
        remainingSeconds: startSeconds,
        isRunning: true,
        hasFinished: false,
      };
    });
    setTimerAlert(null);
  }, []);

  const pauseTimer = useCallback(() => {
    flushFocusElapsed(false, false);
    if (endTimeRef.current !== null) {
      const nextSeconds = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      endTimeRef.current = null;
      setTimer((prev) => ({ ...prev, remainingSeconds: nextSeconds, isRunning: false }));
    } else {
      setTimer((prev) => ({ ...prev, isRunning: false }));
    }
  }, [flushFocusElapsed]);

  const resetTimer = useCallback(() => {
    flushFocusElapsed(false, true);
    endTimeRef.current = null;
    completedHandledRef.current = false;
    setTimerAlert((prev) => (!prev || !prev.kind || prev.kind === 'timer' ? null : prev));

    const prev = timerRef.current;
    const isIdleAtFull =
      !prev.isRunning && !prev.hasFinished && prev.remainingSeconds === prev.durationSeconds;
    const isCustomSetup = prev.durationSeconds !== 25 * 60 || prev.label !== 'Focus session';

    if (isIdleAtFull && isCustomSetup) {
      setTimer({
        label: 'Focus session',
        durationSeconds: 25 * 60,
        remainingSeconds: 25 * 60,
        isRunning: false,
        hasFinished: false,
      });
      showToast('Timer reset to default (25:00)');
    } else {
      setTimer({
        ...prev,
        remainingSeconds: prev.durationSeconds,
        isRunning: false,
        hasFinished: false,
      });
      showToast(`Timer reset to ${formatDurationLabel(prev.durationSeconds)}`);
    }
  }, [flushFocusElapsed, showToast]);

  const addTask = useCallback((input: NewTaskInput) => {
    const currentToday = getLocalDateIso();
    setState((prev) => {
      const project = prev.projects.find((p) => p.id === input.projectId);
      const dayLabel = input.dueLabel
        ? input.dueLabel
        : input.scheduledDay === currentToday
          ? 'Today'
          : input.scheduledDay
            ? input.scheduledDay.slice(5)
            : 'Today';

      const targetDay = input.scheduledDay === undefined ? currentToday : input.scheduledDay;
      const currentTopCount =
        targetDay === null
          ? 0
          : prev.tasks.filter((t) => t.isTopPriority && t.scheduledDay === targetDay).length;
      const newTask: Task = {
        id: `task-${Date.now()}`,
        title: input.title.trim(),
        projectId: input.projectId,
        projectName: project ? project.name : 'General',
        goalId: input.goalId,
        priority: input.priority,
        column: input.column ?? 'todo',
        scheduledDay: targetDay,
        dueLabel: dayLabel,
        duration: input.duration?.trim() || undefined,
        notes: input.notes?.trim() || undefined,
        completed: false,
        isTodayDashboard: input.isTodayDashboard ?? targetDay === currentToday,
        showOnKanban: input.showOnKanban ?? true,
        isTopPriority: targetDay !== null && Boolean(input.isTopPriority) && currentTopCount < 3,
      };
      return { ...prev, tasks: [newTask, ...prev.tasks] };
    });
    showToast(`Task "${input.title.trim()}" added`);
  }, [showToast]);

  const toggleTaskComplete = useCallback((taskId: string) => {
    const currentToday = getLocalDateIso();
    setState((prev) => {
      let delta = 0;
      const tasks = prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const completed = !t.completed;
        delta = completed ? 1 : -1;
        return {
          ...t,
          completed,
          column: completed ? 'done' : t.column === 'done' ? 'todo' : t.column,
          completedAt: completed ? currentToday : undefined,
        } as Task;
      });
      const adjustLast = (arr: number[]) =>
        arr.map((v, i) =>
          i === arr.length - 1 ? Math.max(0, Math.min(4, v + delta)) : v
        );
      return {
        ...prev,
        tasks,
        heatmapDashboard: delta !== 0 ? adjustLast(prev.heatmapDashboard) : prev.heatmapDashboard,
        heatmapProgress: delta !== 0 ? adjustLast(prev.heatmapProgress) : prev.heatmapProgress,
      };
    });
  }, []);

  const moveTaskColumn = useCallback((taskId: string, column: KanbanColumn) => {
    const currentToday = getLocalDateIso();
    setState((prev) => {
      const tasks = prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const completed = column === 'done';
        return {
          ...t,
          column,
          completed,
          completedAt: completed ? currentToday : undefined,
        };
      });
      return { ...prev, tasks };
    });
  }, []);

  const scheduleTaskDay = useCallback((taskId: string, day: string | null) => {
    const currentToday = getLocalDateIso();
    setState((prev) => {
      const tasks = prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const dueLabel =
          day === null
            ? 'Unscheduled'
            : day === currentToday
              ? 'Today'
              : new Date(day + 'T00:00:00').toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                });
        return {
          ...t,
          scheduledDay: day,
          dueLabel,
          isTodayDashboard:
            day === null ? false : day === currentToday ? true : t.isTodayDashboard,
          isTopPriority: day === null ? false : t.isTopPriority,
        };
      });
      return { ...prev, tasks };
    });
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    showToast('Task removed');
  }, [showToast]);

  const setTopPriorityTask = useCallback((taskTitle: string) => {
    const currentToday = getLocalDateIso();
    setState((prev) => {
      const updated = prev.tasks.map((t) =>
        t.title === taskTitle ? { ...t, isTopPriority: true, scheduledDay: currentToday, dueLabel: 'Today' } : t
      );
      return { ...prev, tasks: updated };
    });
  }, []);

  const addGoal = useCallback((input: NewGoalInput) => {
    const iconByCategory: Record<string, string> = {
      'Career & Skills': 'code',
      Growth: 'campaign',
      'Side Project': 'rocket_launch',
      'Health & Habits': 'self_improvement',
      Creative: 'palette',
    };

    const parsedMilestones = (input.milestonesText ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title, idx) => ({
        id: `gm-${Date.now()}-${idx}`,
        title,
        completed: false,
      }));

    const isPrimary = Boolean(input.isPrimary);
    const goalStatus: GoalStatus = isPrimary ? 'active' : input.status ?? 'active';

    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      title: input.title.trim(),
      description: input.description.trim() || 'A meaningful goal broken into clear steps.',
      category: input.category,
      icon: iconByCategory[input.category] ?? 'track_changes',
      status: goalStatus,
      isPrimary,
      targetDate: input.targetDate || '2027-03-30',
      whyItMatters: input.whyItMatters?.trim() || undefined,
      milestones:
        parsedMilestones.length > 0
          ? parsedMilestones
          : [{ id: `gm-${Date.now()}-0`, title: 'Define first milestone', completed: false }],
    };

    setState((prev) => {
      const goals = isPrimary
        ? prev.goals.map((g) => ({ ...g, isPrimary: false }))
        : prev.goals;
      return { ...prev, goals: [newGoal, ...goals] };
    });
    const placementMsg = isPrimary
      ? 'set as primary focus'
      : goalStatus === 'hold'
        ? 'added to Later'
        : 'added to Active goals';
    showToast(`Goal "${newGoal.title}" ${placementMsg}`);
  }, [showToast]);

  const updateGoal = useCallback(
    (goalId: string, input: NewGoalInput) => {
      const iconByCategory: Record<string, string> = {
        'Career & Skills': 'code',
        Growth: 'campaign',
        'Side Project': 'rocket_launch',
        'Health & Habits': 'self_improvement',
        Creative: 'palette',
      };

      const isPrimary = Boolean(input.isPrimary);

      setState((prev) => {
        const goals = prev.goals.map((g) => {
          if (g.id !== goalId) {
            return isPrimary ? { ...g, isPrimary: false } : g;
          }
          const nextStatus: GoalStatus = isPrimary ? 'active' : input.status ?? g.status;
          const existingByTitle = new Map(
            g.milestones.map((m) => [m.title.trim().toLowerCase(), m])
          );
          const rawMilestoneTitles = (input.milestonesText ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const nextMilestones =
            input.milestonesText !== undefined
              ? rawMilestoneTitles.length > 0
                ? rawMilestoneTitles.map((title, idx) => {
                    const existing = existingByTitle.get(title.toLowerCase());
                    return (
                      existing ?? {
                        id: `gm-${Date.now()}-${idx}`,
                        title,
                        completed: false,
                      }
                    );
                  })
                : g.milestones
              : g.milestones;

          return {
            ...g,
            title: input.title.trim() || g.title,
            description: input.description.trim() || g.description,
            category: input.category,
            icon: iconByCategory[input.category] ?? g.icon,
            targetDate: input.targetDate || g.targetDate,
            whyItMatters: input.whyItMatters?.trim() || undefined,
            isPrimary,
            status: nextStatus,
            milestones: nextMilestones,
          };
        });
        return { ...prev, goals };
      });
      showToast(`Goal "${input.title.trim()}" updated`);
    },
    [showToast]
  );

  const setPrimaryGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => ({
        ...g,
        isPrimary: g.id === goalId,
        status: g.id === goalId ? 'active' : g.status,
      })),
    }));
    showToast('Primary focus goal updated');
  }, [showToast]);

  const updateGoalStatus = useCallback((goalId: string, status: GoalStatus) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        return {
          ...g,
          status,
          isPrimary: status === 'active' ? g.isPrimary : false,
          completedDateLabel:
            status === 'completed'
              ? `Achieved ${new Date().toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}`
              : g.completedDateLabel,
        };
      }),
    }));
    const label =
      status === 'active' ? 'Moved to Active' : status === 'hold' ? 'Moved to Later' : 'Marked completed';
    showToast(label);
  }, [showToast]);

  const toggleGoalMilestone = useCallback((goalId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        return {
          ...g,
          milestones: g.milestones.map((m) =>
            m.id === milestoneId
              ? {
                  ...m,
                  completed: !m.completed,
                  completedDate: !m.completed
                    ? new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    : undefined,
                }
              : m
          ),
        };
      }),
    }));
  }, []);

  const deleteGoal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
    showToast('Goal deleted');
  }, [showToast]);

  const addProject = useCallback((input: NewProjectInput) => {
    const todayShort = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const rawItems =
      input.milestones !== undefined
        ? input.milestones.map((item) =>
            typeof item === 'string'
              ? { title: item, completed: false }
              : { title: item.title, completed: Boolean(item.completed) }
          )
        : (input.milestonesText ?? '').split(',').map((title) => ({ title, completed: false }));
    const parsedMilestones = rawItems
      .map((item) => ({ title: item.title.trim(), completed: item.completed }))
      .filter((item) => Boolean(item.title))
      .map((item, idx) => ({
        id: `pm-${Date.now()}-${idx}`,
        title: item.title,
        completed: item.completed,
        completedDate: item.completed ? todayShort : undefined,
      }));

    const newProject: Project = {
      id: `proj-${Date.now()}`,
      name: input.name.trim(),
      description: input.description.trim() || 'Turning ambition into finished work.',
      goalId: input.goalId,
      icon: 'layers',
      iconTone: Math.random() > 0.5 ? 'primary' : 'secondary',
      status: 'In progress',
      targetDate: input.targetDate || '2027-02-15',
      nextAction: parsedMilestones[0]?.title || 'Plan initial tasks',
      milestones:
        parsedMilestones.length > 0
          ? parsedMilestones
          : [{ id: `pm-${Date.now()}-0`, title: 'Kick off project', completed: false }],
    };

    setState((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      selectedProjectId: newProject.id,
    }));
    showToast(`Project "${newProject.name}" created`);
  }, [showToast]);

  const updateProject = useCallback(
    (projectId: string, input: NewProjectInput) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          const existingById = new Map(p.milestones.map((m) => [m.id, m]));
          const existingByTitle = new Map(
            p.milestones.map((m) => [m.title.trim().toLowerCase(), m])
          );
          const rawMilestoneTitles = (input.milestonesText ?? '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const todayShort = new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
          const nextMilestones =
            input.milestones !== undefined
              ? input.milestones
                  .map((item) =>
                    typeof item === 'string'
                      ? { id: undefined, title: item.trim(), completed: undefined }
                      : { id: item.id, title: item.title.trim(), completed: item.completed }
                  )
                  .filter((item) => Boolean(item.title))
                  .map((item, idx) => {
                    const existing =
                      (item.id ? existingById.get(item.id) : undefined) ??
                      existingByTitle.get(item.title.toLowerCase());
                    if (existing) {
                      const nextCompleted =
                        item.completed !== undefined ? item.completed : existing.completed;
                      return {
                        ...existing,
                        title: item.title,
                        completed: nextCompleted,
                        completedDate: nextCompleted
                          ? existing.completed
                            ? existing.completedDate
                            : todayShort
                          : undefined,
                      };
                    }
                    const nextCompleted = Boolean(item.completed);
                    return {
                      id: `pm-${Date.now()}-${idx}`,
                      title: item.title,
                      completed: nextCompleted,
                      completedDate: nextCompleted ? todayShort : undefined,
                    };
                  })
              : input.milestonesText !== undefined
                ? rawMilestoneTitles.length > 0
                  ? rawMilestoneTitles.map((title, idx) => {
                      const existing = existingByTitle.get(title.toLowerCase());
                      return (
                        existing ?? {
                          id: `pm-${Date.now()}-${idx}`,
                          title,
                          completed: false,
                        }
                      );
                    })
                  : p.milestones
                : p.milestones;

          return {
            ...p,
            name: input.name.trim() || p.name,
            goalId: input.goalId || p.goalId,
            targetDate: input.targetDate || p.targetDate,
            description: input.description.trim() || p.description,
            status: input.status ?? p.status,
            milestones: nextMilestones,
          };
        }),
      }));
      showToast(`Project "${input.name.trim()}" updated`);
    },
    [showToast]
  );

  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
      }));
      showToast(`Project moved to ${status}`);
    },
    [showToast]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setState((prev) => {
        const remaining = prev.projects.filter((p) => p.id !== projectId);
        return {
          ...prev,
          projects: remaining,
          selectedProjectId:
            prev.selectedProjectId === projectId
              ? remaining[0]?.id ?? ''
              : prev.selectedProjectId,
        };
      });
      showToast('Project deleted');
    },
    [showToast]
  );

  const setSelectedProjectId = useCallback((projectId: string) => {
    setState((prev) => ({ ...prev, selectedProjectId: projectId }));
  }, []);

  const toggleProjectMilestone = useCallback((projectId: string, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const milestones = p.milestones.map((m) =>
          m.id === milestoneId
            ? {
                ...m,
                completed: !m.completed,
                completedDate: !m.completed
                  ? new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                  : undefined,
              }
            : m
        );
        const allDone = milestones.length > 0 && milestones.every((m) => m.completed);
        return {
          ...p,
          milestones,
          status: allDone ? 'Completed' : p.status === 'Completed' ? 'In progress' : p.status,
        };
      }),
    }));
  }, []);

  const updateProjectNextAction = useCallback((projectId: string, nextAction: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, nextAction } : p)),
    }));
  }, []);

  const addTimeBlock = useCallback((block: Omit<TimeBlock, 'id'>) => {
    const nowMs = Date.now();
    const bounds = getTimeBlockBoundsMs(block.day, block.startTime, block.endTime);
    const isPastStart = bounds ? nowMs >= bounds.startMs + 60_000 : false;
    const isPastEnd = bounds ? nowMs >= bounds.endMs + 60_000 : false;

    const status: TimeBlock['status'] = isPastEnd
      ? 'Done'
      : isPastStart
        ? 'In progress'
        : block.status;

    setState((prev) => ({
      ...prev,
      timeBlocks: [
        ...prev.timeBlocks,
        {
          ...block,
          id: `tb-${Date.now()}`,
          status,
          startNotified: isPastStart,
          endNotified: isPastEnd,
        },
      ],
    }));

    if (!isPastStart && !isPastEnd) {
      showToast(
        `Focus block added — alerts set for ${formatTime12h(block.startTime)} & ${formatTime12h(block.endTime)}`
      );
    } else if (!isPastEnd) {
      showToast(`Focus block added — end alert set for ${formatTime12h(block.endTime)}`);
    } else {
      showToast('Focus block added');
    }
  }, [showToast]);

  const deleteTimeBlock = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      timeBlocks: prev.timeBlocks.filter((tb) => tb.id !== id),
    }));
  }, []);

  const toggleShowTimeBlocking = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, showTimeBlocking: !prev.profile.showTimeBlocking },
    }));
  }, []);

  const saveWeeklyReview = useCallback((reflection: string) => {
    const trimmed = reflection.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      weeklyReview: {
        weekKey: getWeekRangeIso().start,
        reflection: trimmed,
        savedAt: new Date().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
      },
    }));
    showToast('Weekly review saved');
  }, [showToast]);

  const deleteWeeklyReview = useCallback(() => {
    setState((prev) => ({
      ...prev,
      weeklyReview: {
        weekKey: getWeekRangeIso().start,
        reflection: '',
        savedAt: '',
      },
    }));
    showToast('Weekly review deleted');
  }, [showToast]);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const updateProfile = useCallback((updates: Partial<AppState['profile']>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...updates },
    }));
    showToast('Settings saved');
  }, [showToast]);

  const applyRecoveryReset = useCallback(
    (keepIds: string[], removeIds: string[], nextPriorityTitle: string) => {
      const currentToday = getLocalDateIso();
      setState((prev) => {
        const tasks = prev.tasks
          .filter((t) => !removeIds.includes(t.id))
          .map((t) => {
            if (keepIds.includes(t.id)) {
              return {
                ...t,
                scheduledDay: currentToday,
                dueLabel: 'Today',
                isTodayDashboard: true,
                isTopPriority: t.title === nextPriorityTitle || t.isTopPriority,
              };
            }
            return t;
          });
        return { ...prev, tasks };
      });
      showToast('Plan reset — focus on your next step');
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    const currentToday = getLocalDateIso();
    const currentWeekStart = getWeekRangeIso().start;

    endTimeRef.current = null;
    completedHandledRef.current = false;
    sessionRunStartMsRef.current = null;
    sessionRunCapSecRef.current = 0;
    sessionAccumulatedSecRef.current = 0;
    notifiedTimeBlockKeysRef.current.clear();
    lastResetDateRef.current = currentToday;
    lastResetWeekRef.current = currentWeekStart;
    setLiveFocusElapsedSeconds(0);
    setTimerAlert(null);
    setTimer({
      label: 'Focus session',
      durationSeconds: 25 * 60,
      remainingSeconds: 25 * 60,
      isRunning: false,
      hasFinished: false,
    });
    setPendingGoalDetailId(null);

    setState({
      goals: [],
      projects: [],
      tasks: [],
      timeBlocks: [],
      notifications: [],
      weeklyReview: {
        weekKey: currentWeekStart,
        reflection: '',
        savedAt: '',
      },
      profile: {
        name: '',
        role: '',
        bio: '',
        avatarUrl: SEED_STATE.profile.avatarUrl,
        weeklyTarget: 12,
        showTimeBlocking: true,
        dailyReminders: true,
      },
      heatmapDashboard: Array.from({ length: 84 }, () => 0),
      heatmapProgress: Array.from({ length: 84 }, () => 0),
      selectedProjectId: '',
      lastTodayResetDate: currentToday,
      lastWeeklyResetWeekStart: currentWeekStart,
      focusSecondsByDate: {},
      focusBestSessionByDate: {},
      focusSessionsByDate: {},
      isFreshWorkspace: true,
    });

    setActivePage('dashboard');
    showToast('All data removed — ready for a fresh start');
  }, [showToast]);

  return (
    <FocusflowContext.Provider
      value={{
        state,
        todayIso,
        activePage,
        setActivePage,
        toastMessage,
        showToast,
        addTask,
        toggleTaskComplete,
        moveTaskColumn,
        scheduleTaskDay,
        deleteTask,
        setTopPriorityTask,
        addGoal,
        updateGoal,
        setPrimaryGoal,
        updateGoalStatus,
        toggleGoalMilestone,
        deleteGoal,
        pendingGoalDetailId,
        setPendingGoalDetailId,
        addProject,
        updateProject,
        updateProjectStatus,
        deleteProject,
        setSelectedProjectId,
        toggleProjectMilestone,
        updateProjectNextAction,
        addTimeBlock,
        deleteTimeBlock,
        toggleShowTimeBlocking,
        saveWeeklyReview,
        deleteWeeklyReview,
        markAllNotificationsRead,
        updateProfile,
        applyRecoveryReset,
        resetDemoData,
        timer,
        liveFocusElapsedSeconds,
        timerAlert,
        dismissTimerAlert,
        setTimerDuration,
        setTimerLabel,
        startTimer,
        pauseTimer,
        resetTimer,
      }}
    >
      {children}
    </FocusflowContext.Provider>
  );
}

export function useFocusflow() {
  const ctx = useContext(FocusflowContext);
  if (!ctx) throw new Error('useFocusflow must be used within FocusflowProvider');
  return ctx;
}
