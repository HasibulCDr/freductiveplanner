export type NavPage = 'dashboard' | 'goals' | 'projects' | 'planner' | 'progress';

export type Priority = 'High' | 'Medium' | 'Low';

export type GoalStatus = 'active' | 'hold' | 'completed';

export type ProjectStatus = 'On track' | 'In progress' | 'Completed';

export type KanbanColumn = 'backlog' | 'todo' | 'in_progress' | 'done';

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  completedDate?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  status: GoalStatus;
  isPrimary: boolean;
  targetDate: string; // e.g., '2027-03-30'
  whyItMatters?: string;
  milestones: Milestone[];
  completedDateLabel?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  goalId: string;
  icon: string;
  iconTone: 'primary' | 'secondary';
  status: ProjectStatus;
  targetDate: string;
  milestones: Milestone[];
  nextAction: string;
}

export interface Task {
  id: string;
  title: string;
  projectId: string;
  projectName: string;
  goalId?: string;
  priority: Priority;
  column: KanbanColumn;
  scheduledDay: string | null; // YYYY-MM-DD or null for unscheduled inbox
  dueLabel: string; // e.g., 'Today', 'Dec 29', 'Jan 8'
  duration?: string;
  notes?: string;
  isMilestone?: boolean;
  isTopPriority?: boolean;
  completed: boolean;
  completedAt?: string;
  isTodayDashboard?: boolean;
  showOnKanban?: boolean;
}

export interface TimeBlock {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  tone: 'primary' | 'secondary';
  status: 'Scheduled' | 'In progress' | 'Done';
  day: string; // YYYY-MM-DD
  startNotified?: boolean;
  endNotified?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  page: NavPage;
}

export interface WeeklyReview {
  weekKey: string;
  reflection: string;
  savedAt: string;
}

export interface Profile {
  name: string;
  role: string;
  bio?: string;
  avatarUrl: string;
  weeklyTarget: number;
  showTimeBlocking: boolean;
  dailyReminders: boolean;
}

export interface AppState {
  goals: Goal[];
  projects: Project[];
  tasks: Task[];
  timeBlocks: TimeBlock[];
  notifications: NotificationItem[];
  weeklyReview: WeeklyReview;
  profile: Profile;
  heatmapDashboard: number[];
  heatmapProgress: number[];
  selectedProjectId: string;
  lastTodayResetDate?: string; // YYYY-MM-DD (local date)
  lastWeeklyResetWeekStart?: string; // YYYY-MM-DD (Monday of last reset week)
  focusSecondsByDate?: Record<string, number>; // YYYY-MM-DD -> total focused seconds
  focusBestSessionByDate?: Record<string, number>; // YYYY-MM-DD -> longest single session seconds
  focusSessionsByDate?: Record<string, number>; // YYYY-MM-DD -> completed sessions count
  isFreshWorkspace?: boolean; // true after user removes all sample/workspace data for a fresh start
}
