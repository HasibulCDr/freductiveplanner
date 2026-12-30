import { AppState } from '../types';

export const ASSETS = {
  avatarAlex:
    'https://lh3.googleusercontent.com/aida/ALJJyrBJS_USwB8ElI_rbH0wlyCR3y_Re_5wodZkrPfWT6VD6d0mw6dkt75NEDXW6O4Ej4wpzfbdu12dgxIgtrJ9Wf6MS3Mc9Y8IsHlIb0Vm9a-8kbYZ6skS4YUoX1Ja1jVC2ueyZOzkkvOL6n49yRzc_9EG05bEYna8L7yaWgR390Lc_nVAdUeU0VE8JVncVb4-L8ieX22SUIKGs4OKO-o8rpzOqPiRBAjWnirYiju9xLLk_DU-tBvL',
  laptopFocus:
    'https://lh3.googleusercontent.com/aida/ALJJyrCHZQ1js6P4V4Swfwc-SHILldpIRsb4yW00Ybe4QX0OAqj_H1KkPQseZwzh2iFGc_eUuqECip6yYidNWvzjMQFZhuVW43v-dWFm6iim6_jMcqaSwp9m_1Wh21zsyd0bDORZNyQd5YnplMCVKhFBUrKhRzlebdMqcA7p6CAOLqCHEnNurULtvU1eHQKP3iX_w5pePUXCH59oGebcuHJfHHLsayvO_sC_HRemryFi8R_ZmJZvYEZ56w',
  calendarMilestone:
    'https://lh3.googleusercontent.com/aida/ALJJyrCSiWiyOXlig5-QkKS-bAehhcLHfrNhWJjf13IS3-rSxLTp1DK-AxFAKtuMRL-hOiqh2wYsrLeSVVbBAAvMYmaOkxb_dFYFOGPCFaOw-uW8Qo0OkCv4xy0ORabjIMqrUXPBawcY3lbEqzHmB7etv7ExEWkKUBjiej5DtN-Wh5OtiL6HlPoEqijUn9AOz_-CXGhBx1uzcT4TkNnXL335FwyUaw-G4_9JZFogSU3MV8toBhHCqD4I7xLCO677s48',
};

export function getLocalDateIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalIso(iso: string): Date {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date();
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function getWeekStartDate(date = new Date()): Date {
  const offsetFromMonday = (date.getDay() + 6) % 7; // Mon=0 .. Sun=6
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offsetFromMonday);
}

export function getWeekRangeIso(date = new Date()): { start: string; end: string } {
  const monday = getWeekStartDate(date);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  return { start: getLocalDateIso(monday), end: getLocalDateIso(sunday) };
}

export const TODAY_ISO = getLocalDateIso();

export const SEED_STATE: AppState = {
  profile: {
    name: 'Alex',
    role: 'Student',
    bio: '',
    avatarUrl: ASSETS.avatarAlex,
    weeklyTarget: 12,
    showTimeBlocking: true,
    dailyReminders: true,
  },
  selectedProjectId: 'proj-portfolio',
  goals: [
    {
      id: 'goal-frontend',
      title: 'Become a Frontend Developer',
      description: 'Master modern React, TypeScript, and UI design to land a frontend role.',
      category: 'Career & Skills',
      icon: 'code',
      status: 'active',
      isPrimary: true,
      targetDate: '2027-03-30',
      whyItMatters: 'Build creative, useful products on the web and grow a flexible career.',
      milestones: [
        { id: 'gm-1', title: 'Complete JavaScript ES6+ fundamentals', completed: true, completedDate: 'Nov 12' },
        { id: 'gm-2', title: 'Build 3 interactive React mini-apps', completed: true, completedDate: 'Dec 02' },
        { id: 'gm-3', title: 'Set up React & Tailwind architecture', completed: true, completedDate: 'Dec 23' },
        { id: 'gm-4', title: 'Build portfolio website', completed: false },
        { id: 'gm-5', title: 'Write 2 technical case studies', completed: false },
        { id: 'gm-6', title: 'Prepare frontend interview questions', completed: false },
        { id: 'gm-7', title: 'Apply to 15 target roles', completed: false },
      ],
    },
    {
      id: 'goal-brand',
      title: 'Build a Personal Brand',
      description: 'Share consistent design and engineering learnings online.',
      category: 'Growth',
      icon: 'campaign',
      status: 'active',
      isPrimary: false,
      targetDate: '2027-04-18',
      whyItMatters: 'Attract collaborators and document my learning journey publicly.',
      milestones: [
        { id: 'gm-8', title: 'Define content pillars & bio', completed: true, completedDate: 'Dec 19' },
        { id: 'gm-9', title: 'Design visual profile kit', completed: true, completedDate: 'Dec 21' },
        { id: 'gm-10', title: 'Publish first 5 short posts', completed: false },
        { id: 'gm-11', title: 'Start monthly newsletter', completed: false },
        { id: 'gm-12', title: 'Reach 500 engaged readers', completed: false },
        { id: 'gm-13', title: 'Collaborate on 1 guest post', completed: false },
      ],
    },
    {
      id: 'goal-product',
      title: 'Launch a Digital Product',
      description: 'Create and ship a lightweight micro-tool solving a real daily problem.',
      category: 'Side Project',
      icon: 'rocket_launch',
      status: 'active',
      isPrimary: false,
      targetDate: '2027-06-10',
      whyItMatters: 'Learn the full loop from idea validation to real users.',
      milestones: [
        { id: 'gm-14', title: 'Validate digital product problem', completed: true, completedDate: 'Dec 14' },
        { id: 'gm-15', title: 'Draft minimal MVP scope', completed: false },
        { id: 'gm-16', title: 'Design clickable prototype', completed: false },
        { id: 'gm-17', title: 'Ship private beta to 10 testers', completed: false },
        { id: 'gm-18', title: 'Polish onboarding & pricing', completed: false },
        { id: 'gm-19', title: 'Public launch day', completed: false },
      ],
    },
    // Parking lot ("Later")
    {
      id: 'goal-video',
      title: 'Learn Video Editing',
      description: 'Edit crisp project demos and short learning logs.',
      category: 'Creative',
      icon: 'movie_edit',
      status: 'hold',
      isPrimary: false,
      targetDate: '2027-09-01',
      milestones: [
        { id: 'gm-20', title: 'Complete beginner editing course', completed: false },
        { id: 'gm-21', title: 'Publish first 2-minute demo reel', completed: false },
      ],
    },
    {
      id: 'goal-design',
      title: 'Learn Graphic Design',
      description: 'Sharpen typography, color theory, and layout skills.',
      category: 'Creative',
      icon: 'palette',
      status: 'hold',
      isPrimary: false,
      targetDate: '2027-09-15',
      milestones: [
        { id: 'gm-22', title: 'Study grid systems and hierarchy', completed: false },
        { id: 'gm-23', title: 'Design 3 poster studies', completed: false },
      ],
    },
    {
      id: 'goal-business',
      title: 'Start an Online Business',
      description: 'Explore sustainable freelance or digital product revenue.',
      category: 'Side Project',
      icon: 'storefront',
      status: 'hold',
      isPrimary: false,
      targetDate: '2027-11-01',
      milestones: [
        { id: 'gm-24', title: 'Research niche audience needs', completed: false },
        { id: 'gm-25', title: 'Create simple landing page', completed: false },
      ],
    },
    {
      id: 'goal-speaking',
      title: 'Improve Public Speaking',
      description: 'Present projects clearly at local meetups and online demos.',
      category: 'Growth',
      icon: 'record_voice_over',
      status: 'hold',
      isPrimary: false,
      targetDate: '2027-10-15',
      milestones: [
        { id: 'gm-26', title: 'Record 3 practice lightning talks', completed: false },
        { id: 'gm-27', title: 'Give first community talk', completed: false },
      ],
    },
    // Completed goals (5)
    {
      id: 'goal-done-js',
      title: 'Master JavaScript Fundamentals',
      description: 'Deep dive into closures, async/await, and DOM APIs.',
      category: 'Career & Skills',
      icon: 'javascript',
      status: 'completed',
      isPrimary: false,
      targetDate: '2026-11-12',
      completedDateLabel: 'Achieved Nov 12, 2026',
      milestones: [{ id: 'gd-1', title: 'Finish JS curriculum', completed: true, completedDate: 'Nov 12' }],
    },
    {
      id: 'goal-done-books',
      title: 'Read 12 Design & Tech Books',
      description: 'Read one thoughtful book each month.',
      category: 'Growth',
      icon: 'menu_book',
      status: 'completed',
      isPrimary: false,
      targetDate: '2026-10-28',
      completedDateLabel: 'Achieved Oct 28, 2026',
      milestones: [{ id: 'gd-2', title: 'Read 12th book', completed: true, completedDate: 'Oct 28' }],
    },
    {
      id: 'goal-done-writing',
      title: 'Complete 30-Day Writing Habit',
      description: 'Write 200 words every morning for 30 straight days.',
      category: 'Health & Habits',
      icon: 'edit_note',
      status: 'completed',
      isPrimary: false,
      targetDate: '2026-09-19',
      completedDateLabel: 'Achieved Sep 19, 2026',
      milestones: [{ id: 'gd-3', title: 'Day 30 reflection', completed: true, completedDate: 'Sep 19' }],
    },
    {
      id: 'goal-done-css',
      title: 'Build Responsive CSS Portfolio Mock',
      description: 'Practice Flexbox, Grid, and mobile-first layouts.',
      category: 'Career & Skills',
      icon: 'grid_view',
      status: 'completed',
      isPrimary: false,
      targetDate: '2026-08-14',
      completedDateLabel: 'Achieved Aug 14, 2026',
      milestones: [{ id: 'gd-4', title: 'Ship responsive grid demo', completed: true, completedDate: 'Aug 14' }],
    },
    {
      id: 'goal-done-git',
      title: 'Learn Git & GitHub Workflow',
      description: 'Branching, pull requests, and clean commit history.',
      category: 'Career & Skills',
      icon: 'merge',
      status: 'completed',
      isPrimary: false,
      targetDate: '2026-07-09',
      completedDateLabel: 'Achieved Jul 09, 2026',
      milestones: [{ id: 'gd-5', title: 'First open-source PR merged', completed: true, completedDate: 'Jul 09' }],
    },
  ],
  projects: [
    {
      id: 'proj-portfolio',
      name: 'Portfolio Website',
      description: 'A clean personal website showcasing frontend case studies, writing, and experiments.',
      goalId: 'goal-frontend',
      icon: 'code',
      iconTone: 'secondary',
      status: 'On track',
      targetDate: '2027-01-15',
      nextAction: 'Finish homepage layout',
      milestones: [
        { id: 'pm-1', title: 'Set up React & Tailwind architecture', completed: true, completedDate: 'Dec 23' },
        { id: 'pm-2', title: 'Create basic folder structure', completed: true, completedDate: 'Dec 23' },
        { id: 'pm-3', title: 'Define visual tokens & typography', completed: true, completedDate: 'Dec 24' },
        { id: 'pm-4', title: 'Publish first version', completed: false },
        { id: 'pm-5', title: 'Add interactive case studies', completed: false },
        { id: 'pm-6', title: 'Connect custom domain', completed: false },
      ],
    },
    {
      id: 'proj-brand',
      name: 'Build a Personal Brand',
      description: 'Weekly writing notes, project breakdowns, and crisp social profile assets.',
      goalId: 'goal-brand',
      icon: 'campaign',
      iconTone: 'primary',
      status: 'In progress',
      targetDate: '2027-02-28',
      nextAction: 'Review design references',
      milestones: [
        { id: 'pm-7', title: 'Define content pillars & bio', completed: true, completedDate: 'Dec 19' },
        { id: 'pm-8', title: 'Design banner & avatar kit', completed: false },
        { id: 'pm-9', title: 'Publish launch introduction thread', completed: false },
        { id: 'pm-10', title: 'Schedule first 4 weekly notes', completed: false },
        { id: 'pm-11', title: 'Set up newsletter signup', completed: false },
      ],
    },
    {
      id: 'proj-microtool',
      name: 'Focus Timer Micro-Tool',
      description: 'Minimal ambient session timer built as a companion digital product.',
      goalId: 'goal-product',
      icon: 'timer',
      iconTone: 'secondary',
      status: 'In progress',
      targetDate: '2027-03-20',
      nextAction: 'Draft minimal MVP scope',
      milestones: [
        { id: 'pm-12', title: 'Validate digital product problem', completed: true, completedDate: 'Dec 14' },
        { id: 'pm-13', title: 'Sketch timer interface', completed: false },
        { id: 'pm-14', title: 'Implement keyboard shortcuts', completed: false },
        { id: 'pm-15', title: 'Share beta link with testers', completed: false },
      ],
    },
    {
      id: 'proj-js-notes',
      name: 'JS Study Guide',
      description: 'Structured personal reference of modern JavaScript patterns.',
      goalId: 'goal-done-js',
      icon: 'menu_book',
      iconTone: 'primary',
      status: 'Completed',
      targetDate: '2026-11-12',
      nextAction: 'All milestones complete',
      milestones: [
        { id: 'pm-16', title: 'Async & Promises guide', completed: true, completedDate: 'Nov 02' },
        { id: 'pm-17', title: 'Publish clean markdown repo', completed: true, completedDate: 'Nov 12' },
      ],
    },
    {
      id: 'proj-writing-log',
      name: '30-Day Writing Log',
      description: 'Daily short essays focused on clarity and consistency.',
      goalId: 'goal-done-writing',
      icon: 'edit_note',
      iconTone: 'secondary',
      status: 'Completed',
      targetDate: '2026-09-19',
      nextAction: 'All milestones complete',
      milestones: [
        { id: 'pm-18', title: 'Complete 30 consecutive entries', completed: true, completedDate: 'Sep 19' },
      ],
    },
  ],
  tasks: [
    // Today's Dashboard Tasks
    {
      id: 'task-dash-1',
      title: 'Finish portfolio homepage',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      goalId: 'goal-frontend',
      priority: 'High',
      column: 'todo',
      scheduledDay: null,
      dueLabel: 'Today',
      completed: false,
      isTodayDashboard: true,
      showOnKanban: false,
    },
    {
      id: 'task-dash-2',
      title: 'Study React hooks',
      projectId: 'proj-portfolio',
      projectName: 'Frontend Dev',
      goalId: 'goal-frontend',
      priority: 'Medium',
      column: 'todo',
      scheduledDay: '2026-12-28',
      dueLabel: 'Today',
      completed: false,
      isTodayDashboard: true,
      isTopPriority: true,
      showOnKanban: false,
    },
    {
      id: 'task-dash-3',
      title: 'Review project references',
      projectId: 'proj-brand',
      projectName: 'Personal Brand',
      goalId: 'goal-brand',
      priority: 'Low',
      column: 'todo',
      scheduledDay: null,
      dueLabel: 'Today',
      completed: false,
      isTodayDashboard: true,
      showOnKanban: false,
    },

    // Kanban Board Tasks (matching Focusflow___Projects.html)
    {
      id: 'kb-1',
      title: 'Research portfolio references',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Low',
      column: 'backlog',
      scheduledDay: null,
      dueLabel: 'Jan 8',
      notes: 'Collect 5 clean minimal developer portfolio layouts.',
      completed: false,
      showOnKanban: true,
    },
    {
      id: 'kb-2',
      title: 'Write project introduction',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'backlog',
      scheduledDay: null,
      dueLabel: 'Jan 10',
      completed: false,
      showOnKanban: true,
    },
    {
      id: 'kb-3',
      title: 'Finalise homepage layout',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'High',
      column: 'todo',
      scheduledDay: '2026-12-28',
      dueLabel: 'Today',
      notes: 'Tighten hero spacing and CTA alignment.',
      completed: false,
      isTopPriority: true,
      showOnKanban: true,
    },
    {
      id: 'kb-4',
      title: 'Select typography',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'todo',
      scheduledDay: null,
      dueLabel: 'Dec 30',
      completed: false,
      showOnKanban: true,
    },
    {
      id: 'kb-5',
      title: 'Prepare responsive design',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'todo',
      scheduledDay: null,
      dueLabel: 'Jan 2',
      completed: false,
      showOnKanban: true,
    },
    {
      id: 'kb-6',
      title: 'Build navigation component',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'High',
      column: 'in_progress',
      scheduledDay: '2026-12-29',
      dueLabel: 'Dec 29',
      notes: 'Include mobile drawer and active indicator.',
      completed: false,
      showOnKanban: true,
    },
    {
      id: 'kb-7',
      title: 'Create hero section',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'in_progress',
      scheduledDay: null,
      dueLabel: 'Dec 29',
      completed: false,
      showOnKanban: true,
    },
    {
      id: 'kb-8',
      title: 'Set up React project',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'done',
      scheduledDay: null,
      dueLabel: 'Dec 22',
      completed: true,
      completedAt: '2026-12-22',
      showOnKanban: true,
    },
    {
      id: 'kb-9',
      title: 'Create basic folder structure',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Low',
      column: 'done',
      scheduledDay: null,
      dueLabel: 'Dec 23',
      completed: true,
      completedAt: '2026-12-23',
      showOnKanban: true,
    },

    // Additional Planner Weekly Tasks (matching Focusflow___Planner.html)
    {
      id: 'pl-tue-2',
      title: 'Review design references',
      projectId: 'proj-brand',
      projectName: 'Personal Brand',
      priority: 'Low',
      column: 'todo',
      scheduledDay: '2026-12-29',
      dueLabel: 'Dec 29',
      completed: false,
      showOnKanban: false,
    },
    {
      id: 'pl-wed-1',
      title: 'Work on responsive design',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'todo',
      scheduledDay: '2026-12-30',
      dueLabel: 'Dec 30',
      completed: false,
      showOnKanban: false,
    },
    {
      id: 'pl-thu-1',
      title: 'Complete portfolio sections',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'todo',
      scheduledDay: '2026-12-31',
      dueLabel: 'Dec 31',
      completed: false,
      showOnKanban: false,
    },
    {
      id: 'pl-fri-1',
      title: 'Test portfolio',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Medium',
      column: 'todo',
      scheduledDay: '2027-01-01',
      dueLabel: 'Jan 1',
      completed: false,
      showOnKanban: false,
    },
    {
      id: 'pl-fri-2',
      title: 'Publish first version',
      projectId: 'proj-portfolio',
      projectName: 'Milestone',
      priority: 'High',
      column: 'todo',
      scheduledDay: '2027-01-01',
      dueLabel: 'Friday',
      isMilestone: true,
      completed: false,
      showOnKanban: false,
    },
    // Top 3 priority completed item
    {
      id: 'pl-pri-3',
      title: 'Write blog draft',
      projectId: 'proj-brand',
      projectName: 'Personal Brand',
      priority: 'Medium',
      column: 'done',
      scheduledDay: null,
      dueLabel: 'Today',
      isTopPriority: true,
      completed: true,
      completedAt: '2026-12-28',
      showOnKanban: false,
    },

    // Unscheduled Task Inbox
    {
      id: 'inbox-1',
      title: 'Research hosting options',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Low',
      column: 'backlog',
      scheduledDay: null,
      dueLabel: 'Unscheduled',
      completed: false,
      showOnKanban: false,
    },
    {
      id: 'inbox-2',
      title: 'Learn CSS Grid',
      projectId: 'proj-portfolio',
      projectName: 'Frontend Dev',
      priority: 'Medium',
      column: 'backlog',
      scheduledDay: null,
      dueLabel: 'Unscheduled',
      completed: false,
      showOnKanban: false,
    },
    {
      id: 'inbox-3',
      title: 'Write project documentation',
      projectId: 'proj-portfolio',
      projectName: 'Portfolio Website',
      priority: 'Low',
      column: 'backlog',
      scheduledDay: null,
      dueLabel: 'Unscheduled',
      completed: false,
      showOnKanban: false,
    },
  ],
  timeBlocks: [
    {
      id: 'tb-1',
      title: 'Finish homepage layout',
      startTime: '09:00',
      endTime: '10:30',
      tone: 'primary',
      status: 'Scheduled',
      day: '2026-12-28',
    },
    {
      id: 'tb-2',
      title: 'Study React hooks',
      startTime: '14:00',
      endTime: '15:00',
      tone: 'secondary',
      status: 'Scheduled',
      day: '2026-12-28',
    },
  ],
  notifications: [
    {
      id: 'n-1',
      title: 'Milestone approaching',
      description: '"Publish first version" is due this Friday.',
      time: '2h ago',
      read: false,
      page: 'projects',
    },
    {
      id: 'n-2',
      title: 'Great momentum this week',
      description: 'You are +33% ahead of last week’s pace.',
      time: 'Yesterday',
      read: false,
      page: 'progress',
    },
    {
      id: 'n-3',
      title: 'Weekly review ready',
      description: 'Take 3 minutes to reflect and reset your plan.',
      time: '2d ago',
      read: true,
      page: 'progress',
    },
  ],
  weeklyReview: {
    weekKey: '2026-W52',
    reflection: '',
    savedAt: '',
  },
  heatmapDashboard: [
    0, 1, 2, 1, 3, 2, 0, 1, 2, 3, 4, 2, 1, 0, 2, 3, 2, 4, 3, 1, 0, 2, 3, 4, 3,
    2, 1, 1, 2, 4, 3, 4, 2, 1, 0, 1, 2, 3, 4, 2, 3, 1, 2, 3, 4, 4, 3, 2, 1, 2,
    3, 2, 4, 3, 2, 1, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 2, 1, 3,
    2, 1, 2, 4, 3, 2, 1, 3, 4,
  ],
  heatmapProgress: [
    0, 1, 2, 1, 3, 2, 0, 1, 2, 3, 4, 2, 1, 0, 2, 3, 2, 4, 3, 1, 0, 2, 3, 4, 3,
    2, 1, 1, 2, 4, 3, 4, 2, 1, 0, 1, 2, 3, 4, 2, 3, 1, 2, 3, 4, 4, 3, 2, 1, 2,
    3, 2, 4, 3, 2, 1, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 2, 1, 3,
    2, 1, 2, 4, 3, 2, 1, 3, 4,
  ],
};

export function formatShortDate(iso: string): string {
  if (!iso) return 'TBD';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMonthDay(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getGoalProgress(milestones: { completed: boolean }[]): number {
  if (milestones.length === 0) return 0;
  const done = milestones.filter((m) => m.completed).length;
  return Math.round((done / milestones.length) * 100);
}

export function getGoalTimeLeft(targetIso: string): string {
  if (!targetIso) return 'No target date';
  const targetParts = targetIso.split('-').map(Number);
  if (targetParts.length !== 3 || targetParts.some(Number.isNaN)) return targetIso;
  const targetDate = new Date(targetParts[0], targetParts[1] - 1, targetParts[2]);
  const now = new Date();
  const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((targetDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Past target date';
  if (diffDays === 0) return 'Due today';
  if (diffDays === 1) return '1 day left';
  if (diffDays < 14) return `${diffDays} days left`;
  const weeks = Math.round(diffDays / 7);
  return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} left`;
}

