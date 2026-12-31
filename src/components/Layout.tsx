import React, { useState, useRef, useEffect } from 'react';
import { useFocusflow } from '../context/FocusflowContext';
import { NavPage } from '../types';
import { SettingsModal } from './modals/SettingsModal';

const NAV_ITEMS: { id: NavPage; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'home' },
  { id: 'goals', label: 'Goals', icon: 'track_changes' },
  { id: 'projects', label: 'Projects', icon: 'layers' },
  { id: 'planner', label: 'Planner', icon: 'calendar_month' },
  { id: 'progress', label: 'Progress', icon: 'bar_chart' },
];

const PAGE_LABELS: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  goals: 'Goals',
  projects: 'Projects',
  planner: 'Planner',
  progress: 'Progress',
};

export function Layout({
  children,
  onSignOut,
}: {
  children: React.ReactNode;
  onSignOut: () => void;
}) {
  const {
    state,
    activePage,
    setActivePage,
    toastMessage,
    markAllNotificationsRead,
    setSelectedProjectId,
    timerAlert,
    dismissTimerAlert,
    setTimerDuration,
    startTimer,
  } = useFocusflow();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  const trimmed = searchQuery.trim().toLowerCase();
  const matchingGoals = trimmed
    ? state.goals.filter((g) => g.title.toLowerCase().includes(trimmed)).slice(0, 3)
    : [];
  const matchingProjects = trimmed
    ? state.projects.filter((p) => p.name.toLowerCase().includes(trimmed)).slice(0, 3)
    : [];
  const matchingTasks = trimmed
    ? state.tasks.filter((t) => t.title.toLowerCase().includes(trimmed)).slice(0, 4)
    : [];
  const hasSearchResults =
    matchingGoals.length > 0 || matchingProjects.length > 0 || matchingTasks.length > 0;

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-surface">
      {/* Persistent Left Sidebar (Desktop) */}
      <aside className="w-60 shrink-0 bg-surface-container-lowest border-r border-outline hidden lg:flex flex-col justify-between h-screen p-4 overflow-hidden">
        <div className="flex flex-col gap-6 min-h-0 flex-1 overflow-y-auto no-scrollbar overscroll-contain">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-emphasis"
          >
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect x="2" y="2" width="14" height="14" rx="4" fill="#C7F747" />
              <rect x="12" y="12" width="14" height="14" rx="4" fill="#8065E9" />
              <path d="M12 12H16V16H12V12Z" fill="#17152F" />
            </svg>
            <span className="font-headline font-extrabold text-title-lg text-on-surface tracking-tight">
              Freductive
            </span>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change text-left ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-title-lg ${active ? 'icon-filled' : ''}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility & Profile */}
        <div className="flex flex-col gap-3 pt-4 border-t border-outline shrink-0">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-label text-label-lg transition-colors duration-state-change text-left"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              settings
            </span>
            <span>Settings</span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex items-center justify-between gap-2.5 p-2 rounded-md hover:bg-surface-container transition-colors duration-state-change text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {state.profile.avatarUrl ? (
                <img
                  src={state.profile.avatarUrl}
                  alt={state.profile.name || 'Profile'}
                  className="w-9 h-9 rounded-full object-cover border border-outline shrink-0"
                />
              ) : (
                <span
                  className="material-symbols-outlined w-9 h-9 rounded-full border border-outline shrink-0 flex items-center justify-center bg-surface-container text-on-surface-variant"
                  aria-label={state.profile.name || 'Profile'}
                >
                  person
                </span>
              )}
              <div className="min-w-0">
                <p className="font-label text-label-lg text-on-surface truncate">
                  {state.profile.name.trim() || 'Your profile'}
                </p>
                <p className="text-body-sm text-on-surface-variant truncate">
                  {state.profile.role.trim() || 'Set up profile'}
                </p>
              </div>
            </div>
            <span
              className="material-symbols-outlined text-title-md text-on-surface-variant shrink-0"
              aria-hidden="true"
            >
              expand_more
            </span>
          </button>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-screen lg:overflow-y-auto overscroll-contain">
        {/* Top Header */}
        <header className="h-16 shrink-0 bg-surface border-b border-outline px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container-lowest border border-outline text-on-surface"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                menu
              </span>
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body-md">
              <span className="text-on-surface-variant">Workspace</span>
              <span className="text-on-surface-variant" aria-hidden="true">
                /
              </span>
              <span className="text-on-secondary-container font-label text-label-lg">
                {PAGE_LABELS[activePage]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Search */}
            <div ref={searchRef} className="relative hidden sm:block w-64">
              <label className="relative flex items-center w-full">
                <span className="sr-only font-label text-label-md">Search anything</span>
                <span
                  className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3.5 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search anything..."
                  className="w-full rounded-full border border-outline bg-surface-container-lowest pl-10 pr-4 py-1.5 text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
                />
              </label>

              {searchOpen && trimmed && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-surface-container-lowest border border-outline shadow-lg p-2 z-40">
                  {!hasSearchResults ? (
                    <p className="p-3 text-body-sm text-on-surface-variant text-center">
                      No matches for &ldquo;{searchQuery}&rdquo;
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {matchingGoals.length > 0 && (
                        <div>
                          <p className="px-2.5 pt-1.5 pb-1 text-label-sm text-on-surface-variant">
                            Goals
                          </p>
                          {matchingGoals.map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() => {
                                setActivePage('goals');
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left hover:bg-surface-container text-body-sm text-on-surface"
                            >
                              <span className="material-symbols-outlined text-title-md text-on-secondary-container">
                                track_changes
                              </span>
                              <span className="truncate">{g.title}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {matchingProjects.length > 0 && (
                        <div>
                          <p className="px-2.5 pt-1.5 pb-1 text-label-sm text-on-surface-variant">
                            Projects
                          </p>
                          {matchingProjects.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setSelectedProjectId(p.id);
                                setActivePage('projects');
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left hover:bg-surface-container text-body-sm text-on-surface"
                            >
                              <span className="material-symbols-outlined text-title-md text-on-secondary-container">
                                layers
                              </span>
                              <span className="truncate">{p.name}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {matchingTasks.length > 0 && (
                        <div>
                          <p className="px-2.5 pt-1.5 pb-1 text-label-sm text-on-surface-variant">
                            Tasks
                          </p>
                          {matchingTasks.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setActivePage('planner');
                                setSearchOpen(false);
                                setSearchQuery('');
                              }}
                              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left hover:bg-surface-container text-body-sm text-on-surface"
                            >
                              <span className="truncate">{t.title}</span>
                              <span className="text-label-sm text-on-surface-variant shrink-0">
                                {t.dueLabel}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest border border-outline text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  notifications
                </span>
                {unreadCount > 0 && (
                  <span
                    role="status"
                    aria-label="Unread notifications"
                    className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-error"
                  />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-surface-container-lowest border border-outline shadow-lg p-4 z-40">
                  <div className="flex items-center justify-between pb-2.5 border-b border-outline">
                    <h3 className="font-title text-title-md text-on-surface">Notifications</h3>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="font-label text-label-sm text-on-secondary-container hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {state.notifications.length === 0 ? (
                    <p className="py-5 px-2 text-body-sm text-on-surface-variant text-center">
                      No notifications yet.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2 pt-2.5">
                      {state.notifications.map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setActivePage(n.page);
                              setNotifOpen(false);
                            }}
                            className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                              n.read
                                ? 'border-transparent hover:bg-surface-container-low'
                                : 'border-outline bg-secondary-container/40 hover:bg-secondary-container/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-label text-label-md text-on-surface">
                                {n.title}
                              </span>
                              <span className="text-label-sm text-on-surface-variant">{n.time}</span>
                            </div>
                            <p className="text-body-sm text-on-surface-variant mt-0.5">
                              {n.description}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                aria-label="Profile menu"
                className="inline-flex items-center gap-1.5 p-1 pr-2 rounded-full bg-surface-container-lowest border border-outline hover:bg-surface-container transition-colors duration-state-change"
              >
                {state.profile.avatarUrl ? (
                  <img
                    src={state.profile.avatarUrl}
                    alt={state.profile.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="material-symbols-outlined w-8 h-8 rounded-full flex items-center justify-center bg-surface-container text-on-surface-variant"
                    aria-label={state.profile.name || 'Profile'}
                  >
                    person
                  </span>
                )}
                <span
                  className="material-symbols-outlined text-title-md text-on-surface-variant"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl bg-surface-container-lowest border border-outline shadow-lg p-2 z-40">
                  <div className="px-3 py-2 border-b border-outline mb-1">
                    <p className="font-label text-label-lg text-on-surface">
                      {state.profile.name.trim() || 'Your profile'}
                    </p>
                    <p className="text-body-sm text-on-surface-variant">
                      {state.profile.role.trim() || 'Set up profile'}
                    </p>
                    {state.profile.bio && (
                      <p className="text-body-sm text-on-surface-variant mt-1.5 leading-snug break-words">
                        {state.profile.bio}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setSettingsOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined text-title-md">settings</span>
                    Workspace settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActivePage('progress');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                  >
                    <span className="material-symbols-outlined text-title-md">bar_chart</span>
                    Weekly review
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-body-sm text-error hover:bg-error-container"
                  >
                    <span className="material-symbols-outlined text-title-md">logout</span>
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1360px] w-full mx-auto flex flex-col gap-6">
          {children}
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-on-surface/40"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="h-full w-72 rounded-r-xl bg-surface-container-lowest border-r border-outline p-5 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="font-headline text-title-lg text-on-surface">
                  Freductive
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActivePage(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg text-left ${
                        active
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-title-lg ${active ? 'icon-filled' : ''}`}
                      >
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSettingsOpen(true);
              }}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-md text-on-surface-variant hover:bg-surface-container font-label text-label-lg border-t border-outline pt-4"
            >
              <span className="material-symbols-outlined text-title-lg">settings</span>
              <span>Settings</span>
            </button>
          </div>
        </div>
      )}

      {/* Timer & Time Block Notification Pop-up */}
      {timerAlert && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-20 right-5 z-50 w-80 max-w-[calc(100vw-2.5rem)] rounded-xl bg-surface-container-lowest border border-secondary shadow-xl p-4 flex flex-col gap-3"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className={`inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 ${
                  timerAlert.kind === 'timeblock-start'
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-primary-container text-on-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-title-md icon-filled" aria-hidden="true">
                  {timerAlert.kind === 'timeblock-start'
                    ? 'schedule'
                    : timerAlert.kind === 'timeblock-end'
                      ? 'task_alt'
                      : 'notifications_active'}
                </span>
              </span>
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface">{timerAlert.title}</p>
                <p className="text-body-sm text-on-surface-variant mt-0.5">
                  {timerAlert.description}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissTimerAlert}
              aria-label="Dismiss notification"
              className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant shrink-0"
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                close
              </span>
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setActivePage('planner');
                dismissTimerAlert();
              }}
              className="px-3 py-1.5 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-sm hover:bg-surface-container"
            >
              View Planner
            </button>
            {timerAlert.kind === 'timeblock-start' ? (
              <button
                type="button"
                onClick={() => {
                  setTimerDuration(
                    timerAlert.remainingSeconds ?? 25 * 60,
                    timerAlert.timeBlockTitle || 'Focus block'
                  );
                  startTimer();
                }}
                className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-90"
              >
                Start timer
              </button>
            ) : timerAlert.kind === 'timeblock-end' ? (
              <button
                type="button"
                onClick={dismissTimerAlert}
                className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-90"
              >
                Got it
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startTimer()}
                className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-sm hover:opacity-90"
              >
                Start again
              </button>
            )}
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-full bg-on-surface text-surface-container-lowest font-label text-label-md shadow-lg flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-title-md text-primary icon-filled">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
