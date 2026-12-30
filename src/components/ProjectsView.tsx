import React, { useEffect, useRef, useState } from 'react';
import { useFocusflow } from '../context/FocusflowContext';
import { ProjectStatus } from '../types';
import { formatShortDate } from '../data/seed';
import { Modal } from './ui/Modal';
import { SelectField, SelectOption } from './ui/SelectField';
import { DatePickerField } from './ui/DatePickerField';

const PROJECT_STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: 'All statuses', label: 'All statuses', icon: 'filter_list' },
  { value: 'On track', label: 'On track', dotClass: 'bg-primary' },
  { value: 'In progress', label: 'In progress', dotClass: 'bg-secondary' },
  { value: 'Completed', label: 'Completed', dotClass: 'bg-success' },
];

const PROJECT_COLUMNS: {
  id: ProjectStatus;
  title: string;
  dotClass: string;
  badgeClass: string;
}[] = [
  {
    id: 'In progress',
    title: 'In Progress',
    dotClass: 'bg-secondary',
    badgeClass: 'bg-surface-container text-on-surface-variant',
  },
  {
    id: 'On track',
    title: 'On Track',
    dotClass: 'bg-primary',
    badgeClass: 'bg-primary-container text-on-primary-container',
  },
  {
    id: 'Completed',
    title: 'Completed',
    dotClass: 'bg-success',
    badgeClass: 'bg-success-container text-on-success-container',
  },
];

export function ProjectsView() {
  const {
    state,
    addProject,
    updateProject,
    updateProjectStatus,
    deleteProject,
    setSelectedProjectId,
    addTask,
    toggleProjectMilestone,
    updateProjectNextAction,
    showToast,
  } = useFocusflow();

  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ProjectStatus | null>(null);

  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [stuckOpen, setStuckOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [activeCardMenuId, setActiveCardMenuId] = useState<string | null>(null);
  const cardMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeCardMenuId) return;
    const onPointerDown = (e: MouseEvent) => {
      if (cardMenuRef.current && !cardMenuRef.current.contains(e.target as Node)) {
        setActiveCardMenuId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveCardMenuId(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeCardMenuId]);

  // Create / Edit Project fields
  const defaultGoalId = state.goals.find((g) => g.status === 'active')?.id ?? state.goals[0]?.id ?? '';
  const [projName, setProjName] = useState('');
  const [projGoalId, setProjGoalId] = useState(defaultGoalId);
  const [projTargetDate, setProjTargetDate] = useState('2027-02-15');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('In progress');
  const [projDesc, setProjDesc] = useState('');
  const [projMilestones, setProjMilestones] = useState<
    Array<{ id?: string; title: string; completed: boolean }>
  >([]);
  const [milestoneDraft, setMilestoneDraft] = useState('');
  const [showMilestoneInput, setShowMilestoneInput] = useState(false);
  const [editingMilestoneIdx, setEditingMilestoneIdx] = useState<number | null>(null);
  const [editingMilestoneDraft, setEditingMilestoneDraft] = useState('');

  const editingProject = editingProjectId
    ? state.projects.find((p) => p.id === editingProjectId) ?? null
    : null;

  // Stuck mode fields
  const [stuckBlocker, setStuckBlocker] = useState('');
  const [stuckUnderstand, setStuckUnderstand] = useState('');
  const [stuckSmallest, setStuckSmallest] = useState('');

  const activeProjectsCount = state.projects.filter((p) => p.status !== 'Completed').length;
  const completedProjectsCount = state.projects.filter((p) => p.status === 'Completed').length;

  const selectedProject =
    state.projects.find((p) => p.id === state.selectedProjectId) ?? state.projects[0];
  const selectedGoal = state.goals.find((g) => g.id === selectedProject?.goalId);
  const selectedCompleted = selectedProject?.milestones.filter((m) => m.completed).length ?? 0;
  const selectedTotal = selectedProject?.milestones.length ?? 0;
  const selectedPct = selectedTotal > 0 ? Math.round((selectedCompleted / selectedTotal) * 100) : 0;
  const upcomingMilestone =
    selectedProject?.milestones.find((m) => !m.completed)?.title ?? 'All milestones completed';

  const trimmed = searchQuery.trim().toLowerCase();
  const filteredProjects = state.projects.filter((project) => {
    if (statusFilter !== 'All statuses' && project.status !== statusFilter) return false;
    if (trimmed) {
      const goalTitle = state.goals.find((g) => g.id === project.goalId)?.title ?? '';
      const match =
        project.name.toLowerCase().includes(trimmed) ||
        project.description.toLowerCase().includes(trimmed) ||
        goalTitle.toLowerCase().includes(trimmed);
      if (!match) return false;
    }
    return true;
  });

  const closeProjectModal = () => {
    setCreateProjectOpen(false);
    setEditingProjectId(null);
    setMilestoneDraft('');
    setShowMilestoneInput(false);
    setEditingMilestoneIdx(null);
    setEditingMilestoneDraft('');
  };

  const openCreateProjectModal = () => {
    setEditingProjectId(null);
    setProjName('');
    setProjGoalId(defaultGoalId);
    setProjTargetDate('2027-02-15');
    setProjStatus('In progress');
    setProjDesc('');
    setProjMilestones([]);
    setMilestoneDraft('');
    setShowMilestoneInput(false);
    setEditingMilestoneIdx(null);
    setEditingMilestoneDraft('');
    setCreateProjectOpen(true);
  };

  const openEditProjectModal = (projectId: string) => {
    const project = state.projects.find((p) => p.id === projectId);
    if (!project) return;
    setEditingProjectId(project.id);
    setProjName(project.name);
    setProjGoalId(project.goalId);
    setProjTargetDate(project.targetDate);
    setProjStatus(project.status);
    setProjDesc(project.description);
    setProjMilestones(
      project.milestones.map((m) => ({ id: m.id, title: m.title, completed: m.completed }))
    );
    setMilestoneDraft('');
    setShowMilestoneInput(false);
    setEditingMilestoneIdx(null);
    setEditingMilestoneDraft('');
    setActiveCardMenuId(null);
    setDetailOpen(false);
    setCreateProjectOpen(true);
  };

  const handleAddMilestone = () => {
    const value = milestoneDraft.trim();
    if (!value) return;
    setProjMilestones((prev) => [...prev, { title: value, completed: false }]);
    setMilestoneDraft('');
    setShowMilestoneInput(false);
  };

  const handleToggleMilestoneCompleted = (index: number) => {
    setProjMilestones((prev) =>
      prev.map((item, i) => (i === index ? { ...item, completed: !item.completed } : item))
    );
  };

  const handleStartEditMilestone = (index: number) => {
    setShowMilestoneInput(false);
    setMilestoneDraft('');
    setEditingMilestoneIdx(index);
    setEditingMilestoneDraft(projMilestones[index]?.title ?? '');
  };

  const handleSaveEditMilestone = () => {
    if (editingMilestoneIdx === null) return;
    const value = editingMilestoneDraft.trim();
    if (!value) return;
    setProjMilestones((prev) =>
      prev.map((item, i) => (i === editingMilestoneIdx ? { ...item, title: value } : item))
    );
    setEditingMilestoneIdx(null);
    setEditingMilestoneDraft('');
  };

  const handleCancelEditMilestone = () => {
    setEditingMilestoneIdx(null);
    setEditingMilestoneDraft('');
  };

  const handleRemoveMilestone = (index: number) => {
    setProjMilestones((prev) => prev.filter((_, i) => i !== index));
    if (editingMilestoneIdx === index) {
      setEditingMilestoneIdx(null);
      setEditingMilestoneDraft('');
    } else if (editingMilestoneIdx !== null && index < editingMilestoneIdx) {
      setEditingMilestoneIdx(editingMilestoneIdx - 1);
    }
  };

  const handleProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) return;
    let finalMilestones = projMilestones;
    if (editingMilestoneIdx !== null && editingMilestoneDraft.trim()) {
      const updatedTitle = editingMilestoneDraft.trim();
      finalMilestones = finalMilestones.map((item, i) =>
        i === editingMilestoneIdx ? { ...item, title: updatedTitle } : item
      );
    }
    if (milestoneDraft.trim()) {
      finalMilestones = [...finalMilestones, { title: milestoneDraft.trim(), completed: false }];
    }
    if (editingProjectId) {
      updateProject(editingProjectId, {
        name: projName,
        goalId: projGoalId,
        targetDate: projTargetDate,
        description: projDesc,
        milestones: finalMilestones,
        status: projStatus,
      });
    } else {
      addProject({
        name: projName,
        goalId: projGoalId,
        targetDate: projTargetDate,
        description: projDesc,
        milestones: finalMilestones,
      });
    }
    setProjName('');
    setProjDesc('');
    setProjMilestones([]);
    closeProjectModal();
  };

  const handleStuckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const actionTitle = stuckSmallest.trim();
    if (!actionTitle) return;
    addTask({
      title: actionTitle,
      projectId: selectedProject?.id ?? 'proj-portfolio',
      priority: 'High',
      column: 'todo',
      dueLabel: 'Today',
      notes: [stuckBlocker, stuckUnderstand].filter(Boolean).join(' · ') || undefined,
      isTodayDashboard: true,
      showOnKanban: true,
    });
    if (selectedProject) {
      updateProjectNextAction(selectedProject.id, actionTitle);
    }
    setStuckBlocker('');
    setStuckUnderstand('');
    setStuckSmallest('');
    setStuckOpen(false);
    showToast('Next action added to Planner');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface">
            Your Projects
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-1">
            Turn your goals into finished work.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex items-center w-52">
            <span className="sr-only">Search projects</span>
            <span
              className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-full border border-outline bg-surface-container-lowest pl-9 pr-3 py-2 text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <SelectField
            ariaLabel="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={PROJECT_STATUS_FILTER_OPTIONS}
            variant="pill"
            menuAlign="right"
            menuWidthClass="w-48"
          />
          <button
            type="button"
            onClick={openCreateProjectModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 active:scale-95 transition-transform duration-state-change shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span>Create project</span>
          </button>
        </div>
      </section>

      {/* Selected Project Details & Stuck Mode */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Section 4: Project Details */}
        {selectedProject && (
          <article className="lg:col-span-7 bg-surface-container-lowest border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="font-label text-label-md text-on-secondary-container">
                  Selected project
                </span>
                <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                  {selectedProject.name}
                </h2>
                <p className="text-body-sm text-on-surface-variant mt-0.5">
                  Goal: {selectedGoal?.title ?? 'Personal Growth'} · Target:{' '}
                  {formatShortDate(selectedProject.targetDate)}
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums">
                {selectedPct}% complete
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-surface-container-low border border-outline rounded-lg p-4">
              <div>
                <p className="text-label-sm text-on-surface-variant">Completed milestones</p>
                <p className="font-title text-title-md text-on-surface tabular-nums mt-0.5">
                  {selectedCompleted} / {selectedTotal} milestones
                </p>
              </div>
              <div>
                <p className="text-label-sm text-on-surface-variant">Upcoming milestone</p>
                <p className="font-title text-title-md text-on-surface mt-0.5">
                  {upcomingMilestone}
                </p>
              </div>
              <div>
                <p className="text-label-sm text-on-surface-variant">Next action</p>
                <p className="font-title text-title-md text-on-surface mt-0.5">
                  {selectedProject.nextAction}
                </p>
              </div>
            </div>

            <footer className="flex flex-wrap justify-between items-center gap-3">
              <SelectField
                ariaLabel="Select project"
                value={selectedProject.id}
                onChange={setSelectedProjectId}
                options={state.projects
                  .filter((p) => p.status !== 'Completed')
                  .map((p) => ({
                    value: p.id,
                    label: p.name,
                    icon: p.icon,
                  }))}
                variant="pill"
                menuAlign="left"
                menuWidthClass="w-64"
              />
              <button
                type="button"
                onClick={() => setDetailOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container transition-colors duration-state-change shrink-0"
              >
                <span>Open project details</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </footer>
          </article>
        )}

        {/* Section 5: Stuck Mode */}
        <article className="lg:col-span-5 bg-secondary-container border border-outline rounded-xl p-6 flex flex-col justify-between gap-4 h-full">
          <div className="flex flex-col gap-2">
            <div className="inline-flex items-center gap-2 text-on-secondary-container">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                psychology
              </span>
              <span className="font-label text-label-md">Stuck mode</span>
            </div>
            <h2 className="font-headline text-headline-md text-on-surface">Feeling stuck?</h2>
            <p className="text-body-md text-on-surface-variant text-pretty">
              Turn an overwhelming problem into one manageable next step.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => setStuckOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-on-surface text-surface-container-lowest font-label text-label-lg hover:opacity-90"
            >
              <span>Help me get unstuck</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </article>
      </section>

      {/* Section 1 & 2: Project Overview + View Switcher */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full md:w-auto">
          <div className="bg-surface-container-lowest border border-outline rounded-lg px-3.5 sm:px-4 py-3 flex items-center gap-3 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
            <div className="min-w-0 flex-1 sm:flex-none flex sm:block items-center justify-between gap-2">
              <p className="text-label-sm text-on-surface-variant truncate">Active projects</p>
              <p className="font-headline text-title-lg text-on-surface tabular-nums shrink-0">
                {activeProjectsCount}
              </p>
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline rounded-lg px-3.5 sm:px-4 py-3 flex items-center gap-3 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-success shrink-0" />
            <div className="min-w-0 flex-1 sm:flex-none flex sm:block items-center justify-between gap-2">
              <p className="text-label-sm text-on-surface-variant truncate">Completed</p>
              <p className="font-headline text-title-lg text-on-surface tabular-nums shrink-0">
                {completedProjectsCount}
              </p>
            </div>
          </div>
          <div
            title={
              selectedProject
                ? `${selectedProject.name}: ${selectedCompleted} of ${selectedTotal} milestones completed`
                : 'No project selected'
            }
            className="bg-surface-container-lowest border border-outline rounded-lg px-3.5 sm:px-4 py-3 flex items-center gap-3 min-w-0"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-secondary shrink-0" />
            <div className="min-w-0 flex-1 sm:flex-none flex sm:block items-center justify-between gap-2">
              <p className="text-label-sm text-on-surface-variant truncate">Milestones</p>
              <p className="font-headline text-title-lg text-on-surface tabular-nums shrink-0">
                {selectedCompleted} / {selectedTotal}
              </p>
            </div>
          </div>
        </div>

        <div className="self-start md:self-auto">
          <div
            role="tablist"
            aria-label="Project views"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-container border border-outline"
          >
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === 'board'}
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label text-label-md transition-colors ${
                viewMode === 'board'
                  ? 'bg-surface-container-lowest text-on-surface border border-outline'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                view_kanban
              </span>
              <span>Board View</span>
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label text-label-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-surface-container-lowest text-on-surface border border-outline'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                format_list_bulleted
              </span>
              <span>List View</span>
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Project Board View */}
      {viewMode === 'board' ? (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          {PROJECT_COLUMNS.map((col) => {
            const colProjects = filteredProjects.filter((p) => p.status === col.id);
            const isOver = dragOverCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol((curr) => (curr === col.id ? null : curr))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || draggedProjectId;
                  if (id) updateProjectStatus(id, col.id);
                  setDraggedProjectId(null);
                  setDragOverCol(null);
                }}
                className={`bg-surface-container-low border rounded-lg p-4 flex flex-col gap-3 min-h-[180px] transition-colors ${
                  isOver ? 'border-secondary bg-secondary-container/30' : 'border-outline'
                }`}
              >
                <header className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dotClass}`} />
                    <h2 className="font-title text-title-md text-on-surface">{col.title}</h2>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-sm tabular-nums ${col.badgeClass}`}
                  >
                    {colProjects.length}
                  </span>
                </header>

                {colProjects.map((project) => {
                  const isDone = col.id === 'Completed';
                  const isSelected = selectedProject?.id === project.id;
                  const menuOpen = activeCardMenuId === project.id;
                  const goalTitle =
                    state.goals.find((g) => g.id === project.goalId)?.title ?? 'General';
                  const completed = project.milestones.filter((m) => m.completed).length;
                  const total = project.milestones.length;
                  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

                  return (
                    <article
                      key={project.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedProjectId(project.id);
                        e.dataTransfer.setData('text/plain', project.id);
                      }}
                      onDragEnd={() => {
                        setDraggedProjectId(null);
                        setDragOverCol(null);
                      }}
                      onClick={() => setSelectedProjectId(project.id)}
                      className={`relative bg-surface-container-lowest border rounded-md p-4 flex flex-col gap-3 transition-colors duration-state-change cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'border-secondary ring-1 ring-secondary/30'
                          : 'border-outline hover:border-secondary'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`inline-flex items-center justify-center w-9 h-9 rounded-md shrink-0 ${
                              project.iconTone === 'primary'
                                ? 'bg-primary-container text-on-primary-container'
                                : 'bg-secondary-container text-on-secondary-container'
                            }`}
                          >
                            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                              {project.icon}
                            </span>
                          </span>
                          <span className="text-label-sm text-on-secondary-container font-label truncate">
                            {goalTitle}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditProjectModal(project.id);
                            }}
                            aria-label={`Edit ${project.name}`}
                            title="Edit project"
                            className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
                          >
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              edit
                            </span>
                          </button>
                          <div className="relative shrink-0" ref={menuOpen ? cardMenuRef : undefined}>
                            <button
                              type="button"
                              aria-label={`Project options for ${project.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveCardMenuId(menuOpen ? null : project.id);
                              }}
                              className="w-7 h-7 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant"
                            >
                              <span
                                className="material-symbols-outlined text-body-lg"
                                aria-hidden="true"
                              >
                                more_horiz
                              </span>
                            </button>
                            {menuOpen && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 mt-1 w-44 rounded-lg bg-surface-container-lowest border border-outline shadow-lg p-1.5 z-30"
                              >
                                <button
                                  type="button"
                                  onClick={() => openEditProjectModal(project.id)}
                                  className="w-full text-left px-2.5 py-1.5 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                                >
                                  Edit project
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedProjectId(project.id);
                                    setDetailOpen(true);
                                    setActiveCardMenuId(null);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                                >
                                  Open details
                                </button>
                              {PROJECT_COLUMNS.filter((c) => c.id !== col.id).map((target) => (
                                <button
                                  key={target.id}
                                  type="button"
                                  onClick={() => {
                                    updateProjectStatus(project.id, target.id);
                                    setActiveCardMenuId(null);
                                  }}
                                  className="w-full text-left px-2.5 py-1.5 rounded-md text-body-sm text-on-surface hover:bg-surface-container"
                                >
                                  Move to {target.title}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  deleteProject(project.id);
                                  setActiveCardMenuId(null);
                                }}
                                className="w-full text-left px-2.5 py-1.5 rounded-md text-body-sm text-error hover:bg-error-container/50"
                              >
                                Delete project
                              </button>
                            </div>
                          )}
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3
                          className={`font-title text-title-md ${
                            isDone ? 'text-on-surface-variant' : 'text-on-surface'
                          }`}
                        >
                          {project.name}
                        </h3>
                        <p className="text-body-sm text-on-surface-variant mt-0.5 line-clamp-2">
                          {project.description}
                        </p>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-label-sm tabular-nums text-on-surface-variant">
                          <span>
                            {completed} / {total} milestones
                          </span>
                          <span className="font-label text-on-surface">{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isDone ? 'bg-success' : 'bg-primary'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-outline flex items-center justify-between gap-2 text-body-sm text-on-surface-variant tabular-nums">
                        <span className="truncate">{project.nextAction}</span>
                        <span className="shrink-0">{formatShortDate(project.targetDate)}</span>
                      </div>
                    </article>
                  );
                })}

                {colProjects.length === 0 && (
                  <p className="text-body-sm text-on-surface-variant text-center py-6 border border-dashed border-outline rounded-md">
                    Drop a project here
                  </p>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        /* Project List View */
        <section className="bg-surface-container-lowest border border-outline rounded-xl p-3 sm:p-5 flex flex-col divide-y divide-outline">
          {filteredProjects.map((project) => {
            const goalTitle =
              state.goals.find((g) => g.id === project.goalId)?.title ?? 'General';
            const completed = project.milestones.filter((m) => m.completed).length;
            const total = project.milestones.length;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            return (
              <div
                key={project.id}
                onClick={() => setSelectedProjectId(project.id)}
                className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4 py-3.5 px-2 sm:px-3 hover:bg-surface-container-low rounded-md transition-colors cursor-pointer min-w-0"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-md shrink-0 ${
                      project.iconTone === 'primary'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-secondary-container text-on-secondary-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {project.icon}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-title text-title-md text-on-surface truncate">
                      {project.name}
                    </h3>
                    <p className="text-body-sm text-on-surface-variant truncate">{goalTitle}</p>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 sm:gap-3 w-full md:w-auto min-w-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2 w-full sm:w-36 min-w-0">
                    <div className="flex-1 h-1.5 rounded-full bg-surface-container overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          project.status === 'Completed' ? 'bg-success' : 'bg-primary'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-label-sm font-label text-on-surface tabular-nums w-9 text-right shrink-0">
                      {pct}%
                    </span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap min-w-0 flex-1 md:flex-none justify-between md:justify-end">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                      <SelectField
                        ariaLabel={`Change status for ${project.name}`}
                        value={project.status}
                        onChange={(val) => updateProjectStatus(project.id, val as ProjectStatus)}
                        options={PROJECT_COLUMNS.map((c) => ({
                          value: c.id,
                          label: c.title,
                          dotClass: c.dotClass,
                        }))}
                        variant="chip"
                        menuAlign="right"
                        menuWidthClass="w-40"
                      />
                      <span className="text-body-sm text-on-surface-variant tabular-nums text-left md:text-right md:w-24 whitespace-nowrap shrink-0">
                        {formatShortDate(project.targetDate)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-auto md:ml-0">
                      <button
                        type="button"
                        onClick={() => openEditProjectModal(project.id)}
                        aria-label={`Edit ${project.name}`}
                        title="Edit project"
                        className="w-8 h-8 rounded-full border border-outline hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change shrink-0"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProjectId(project.id);
                          setDetailOpen(true);
                        }}
                        className="px-3 py-1 rounded-full border border-outline text-label-sm font-label text-on-surface hover:bg-surface-container shrink-0"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {filteredProjects.length === 0 && (
            <p className="text-body-sm text-on-surface-variant text-center py-8">
              No projects match your search or status filter.
            </p>
          )}
        </section>
      )}

      {/* Project Details Modal */}
      <Modal
        open={detailOpen && Boolean(selectedProject)}
        onClose={() => setDetailOpen(false)}
        title={selectedProject?.name ?? ''}
        subtitle={
          selectedProject
            ? `Goal: ${selectedGoal?.title ?? 'General'} · Target ${formatShortDate(selectedProject.targetDate)}`
            : ''
        }
      >
        {selectedProject && (
          <div className="py-4 flex flex-col gap-4">
            <p className="text-body-md text-on-surface-variant">{selectedProject.description}</p>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-title text-title-md text-on-surface">Project milestones</h3>
                <span className="text-label-sm font-label text-on-success-container bg-success-container px-2.5 py-0.5 rounded-full tabular-nums">
                  {selectedPct}% complete
                </span>
              </div>
              <ul className="flex flex-col gap-2">
                {selectedProject.milestones.map((m) => (
                  <li key={m.id}>
                    <label className="flex items-center gap-3 p-3 rounded-md border border-outline hover:bg-surface-container-low cursor-pointer">
                      <input
                        type="checkbox"
                        checked={m.completed}
                        onChange={() => toggleProjectMilestone(selectedProject.id, m.id)}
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
            <footer className="flex justify-end gap-3 pt-3 border-t border-outline">
              <button
                type="button"
                onClick={() => openEditProjectModal(selectedProject.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  edit
                </span>
                <span>Edit project</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailOpen(false)}
                className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg"
              >
                Done
              </button>
            </footer>
          </div>
        )}
      </Modal>

      {/* Stuck Mode Modal */}
      <Modal
        open={stuckOpen}
        onClose={() => setStuckOpen(false)}
        title="Let's break it down"
        subtitle="Answer three quick questions to find your smallest next step."
      >
        <form onSubmit={handleStuckSubmit} className="py-4 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">
              1. What is preventing you from moving forward?
            </span>
            <textarea
              rows={2}
              value={stuckBlocker}
              onChange={(e) => setStuckBlocker(e.target.value)}
              placeholder="e.g., Not sure how to structure the responsive grid..."
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">
              2. What do you need to understand or solve?
            </span>
            <textarea
              rows={2}
              value={stuckUnderstand}
              onChange={(e) => setStuckUnderstand(e.target.value)}
              placeholder="e.g., How to stack the hero illustration on mobile..."
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface">
              3. What&apos;s the smallest action you can take right now?
            </span>
            <textarea
              rows={2}
              required
              value={stuckSmallest}
              onChange={(e) => setStuckSmallest(e.target.value)}
              placeholder="e.g., Sketch a 1-column wireframe for 10 minutes"
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <footer className="flex items-center justify-end gap-3 pt-3 border-t border-outline">
            <button
              type="button"
              onClick={() => setStuckOpen(false)}
              className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg"
            >
              Create next action
            </button>
          </footer>
        </form>
      </Modal>

      {/* Create / Edit Project Modal */}
      <Modal
        open={createProjectOpen}
        onClose={closeProjectModal}
        title={editingProject ? 'Edit project' : 'Create project'}
        subtitle={
          editingProject
            ? 'Adjust your project details, linked goal, status, or milestones.'
            : 'Break a goal into concrete milestones and tasks.'
        }
      >
        <form onSubmit={handleProjectSubmit} className="py-4 flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Project name</span>
            <input
              type="text"
              required
              autoFocus
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="e.g., Portfolio Website v2"
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Associated goal</span>
              <SelectField
                value={projGoalId}
                onChange={setProjGoalId}
                options={state.goals
                  .filter((g) => g.status === 'active' || g.id === projGoalId)
                  .map((g) => ({ value: g.id, label: g.title, icon: g.icon }))}
                ariaLabel="Associated goal"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Target date</span>
              <DatePickerField
                value={projTargetDate}
                onChange={setProjTargetDate}
                ariaLabel="Target date"
              />
            </div>
          </div>
          {editingProject && (
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Status</span>
              <SelectField
                value={projStatus}
                onChange={(val) => setProjStatus(val as ProjectStatus)}
                options={PROJECT_COLUMNS.map((c) => ({
                  value: c.id,
                  label: c.title,
                  dotClass: c.dotClass,
                }))}
                ariaLabel="Project status"
              />
            </div>
          )}
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Description</span>
            <textarea
              rows={2}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="What are you building?"
              className="w-full rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
            />
          </label>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">Milestones</span>
              {projMilestones.length > 0 && (
                <span className="text-label-sm font-label text-on-surface-variant tabular-nums">
                  {editingProject || projMilestones.some((m) => m.completed)
                    ? `${projMilestones.filter((m) => m.completed).length} / ${projMilestones.length} done`
                    : `${projMilestones.length} added`}
                </span>
              )}
            </div>

            {projMilestones.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {projMilestones.map((milestone, idx) => {
                  const isEditingItem = editingMilestoneIdx === idx;
                  return (
                    <li
                      key={milestone.id ?? `new-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-outline bg-surface-container-low"
                    >
                      {isEditingItem ? (
                        <div className="flex items-center gap-2 w-full">
                          <input
                            type="text"
                            autoFocus
                            value={editingMilestoneDraft}
                            onChange={(e) => setEditingMilestoneDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEditMilestone();
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                handleCancelEditMilestone();
                              }
                            }}
                            aria-label={`Edit milestone ${milestone.title}`}
                            className="flex-1 min-w-0 rounded-md border border-outline bg-surface-container-lowest px-3 py-1.5 text-body-sm text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleSaveEditMilestone}
                            disabled={!editingMilestoneDraft.trim()}
                            className="px-3 py-1.5 rounded-full bg-secondary text-on-secondary font-label text-label-sm hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-opacity duration-state-change"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelEditMilestone}
                            aria-label="Cancel editing milestone"
                            className="w-7 h-7 rounded-full border border-outline hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface shrink-0 transition-colors duration-state-change"
                          >
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              close
                            </span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={milestone.completed}
                              onChange={() => handleToggleMilestoneCompleted(idx)}
                              aria-label={`Mark milestone ${milestone.title} as ${
                                milestone.completed ? 'incomplete' : 'complete'
                              }`}
                              className="checkbox-circle shrink-0"
                            />
                            <span
                              className={`text-body-sm truncate ${
                                milestone.completed
                                  ? 'line-through text-on-surface-variant'
                                  : 'text-on-surface'
                              }`}
                            >
                              {milestone.title}
                            </span>
                          </label>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleStartEditMilestone(idx)}
                              aria-label={`Edit milestone ${milestone.title}`}
                              title="Edit milestone"
                              className="w-6 h-6 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors duration-state-change"
                            >
                              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                edit
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveMilestone(idx)}
                              aria-label={`Remove milestone ${milestone.title}`}
                              title="Remove milestone"
                              className="w-6 h-6 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-error transition-colors duration-state-change"
                            >
                              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                close
                              </span>
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {showMilestoneInput && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  autoFocus
                  value={milestoneDraft}
                  onChange={(e) => setMilestoneDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMilestone();
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setMilestoneDraft('');
                      setShowMilestoneInput(false);
                    }
                  }}
                  placeholder="e.g., Design system"
                  className="flex-1 min-w-0 rounded-md border border-outline bg-surface-container-lowest px-3.5 py-2 text-body-md text-on-surface focus:border-secondary focus:ring-2 focus:ring-secondary-container focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddMilestone}
                  disabled={!milestoneDraft.trim()}
                  className="px-4 py-2 rounded-full bg-secondary text-on-secondary font-label text-label-md hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-opacity duration-state-change"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMilestoneDraft('');
                    setShowMilestoneInput(false);
                  }}
                  aria-label="Cancel milestone"
                  className="w-9 h-9 rounded-full border border-outline hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface shrink-0 transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={() => {
                  handleCancelEditMilestone();
                  setShowMilestoneInput(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-dashed border-outline bg-surface-container-lowest hover:border-secondary hover:bg-surface-container-low text-on-surface font-label text-label-md transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                  add
                </span>
                <span>Add milestone</span>
              </button>
            </div>
          </div>
          <footer className="flex items-center justify-end gap-3 pt-3 border-t border-outline">
            <button
              type="button"
              onClick={closeProjectModal}
              className="px-4 py-2 rounded-full border border-outline bg-surface-container-lowest text-on-surface font-label text-label-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg"
            >
              {editingProject ? 'Save changes' : 'Create project'}
            </button>
          </footer>
        </form>
      </Modal>
    </div>
  );
}
