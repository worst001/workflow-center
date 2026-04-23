"use client";

import clsx from "clsx";
import { useEffect, useMemo, useState, type ReactNode } from "react";

import { TaskCanvas } from "@/components/flow/task-canvas";
import { TaskDetailPanel } from "@/components/flow/task-detail-panel";
import {
  buildLookup,
  getRelatedTasks,
  matchesTaskFilters,
} from "@/lib/domain/task-flow-view";
import {
  PROJECT_PLATFORM_LABELS,
  PROJECT_PLATFORMS,
  type FlowPosition,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type Project,
  type Subtask,
} from "@/lib/domain/task-flow";
import { useFlowStore } from "@/store/flow-store";

export default function HomePage() {
  const workspace = useFlowStore((state) => state.workspace);
  const selectedBoardId = useFlowStore((state) => state.selectedBoardId);
  const selectedTaskId = useFlowStore((state) => state.selectedTaskId);
  const filters = useFlowStore((state) => state.filters);
  const setBoard = useFlowStore((state) => state.setBoard);
  const selectTask = useFlowStore((state) => state.selectTask);
  const setProjectFilter = useFlowStore((state) => state.setProjectFilter);
  const setStatusFilter = useFlowStore((state) => state.setStatusFilter);
  const setPlatformFilter = useFlowStore((state) => state.setPlatformFilter);
  const setSearch = useFlowStore((state) => state.setSearch);
  const clearFilters = useFlowStore((state) => state.clearFilters);
  const createTask = useFlowStore((state) => state.createTask);
  const updateTask = useFlowStore((state) => state.updateTask);
  const deleteTask = useFlowStore((state) => state.deleteTask);
  const updateTaskPosition = useFlowStore((state) => state.updateTaskPosition);
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false);
  const [topPanelCollapsed, setTopPanelCollapsed] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [focusSnapshot, setFocusSnapshot] = useState<PanelCollapseSnapshot | null>(null);

  const activeBoard =
    workspace.boards.find((board) => board.id === selectedBoardId) ?? workspace.boards[0];

  const projectsById = useMemo(() => buildLookup(workspace.projects), [workspace.projects]);
  const tasksById = useMemo(() => buildLookup(workspace.tasks), [workspace.tasks]);

  const subtasksByTaskId = useMemo(() => {
    return workspace.subtasks.reduce<Record<string, Subtask[]>>(
      (accumulator, subtask) => {
        accumulator[subtask.taskId] ??= [];
        accumulator[subtask.taskId].push(subtask);
        return accumulator;
      },
      {},
    );
  }, [workspace.subtasks]);

  const boardTaskIds = useMemo(
    () => new Set(activeBoard?.taskIds ?? []),
    [activeBoard?.taskIds],
  );

  const boardTasks = useMemo(
    () =>
      workspace.tasks.filter(
        (task) => activeBoard && boardTaskIds.has(task.id) && task.boardId === activeBoard.id,
      ),
    [activeBoard, boardTaskIds, workspace.tasks],
  );

  const boardRelations = useMemo(
    () =>
      workspace.relations.filter(
        (relation) =>
          boardTaskIds.has(relation.sourceTaskId) && boardTaskIds.has(relation.targetTaskId),
      ),
    [boardTaskIds, workspace.relations],
  );

  const filteredTasks = useMemo(
    () =>
      boardTasks.filter((task) =>
        matchesTaskFilters(task, projectsById[task.projectId], filters),
      ),
    [boardTasks, filters, projectsById],
  );

  const filteredTaskIds = useMemo(
    () => new Set(filteredTasks.map((task) => task.id)),
    [filteredTasks],
  );

  useEffect(() => {
    if (!selectedTaskId && filteredTasks[0]) {
      selectTask(filteredTasks[0].id);
      return;
    }

    if (selectedTaskId && !filteredTaskIds.has(selectedTaskId)) {
      selectTask(filteredTasks[0]?.id ?? null);
    }
  }, [filteredTaskIds, filteredTasks, selectTask, selectedTaskId]);

  const selectedTask = selectedTaskId ? tasksById[selectedTaskId] : undefined;
  const selectedProject = selectedTask ? projectsById[selectedTask.projectId] : undefined;
  const selectedSubtasks = selectedTask ? subtasksByTaskId[selectedTask.id] ?? [] : [];
  const selectedRelatedTasks = selectedTask
    ? getRelatedTasks(selectedTask, tasksById, boardRelations)
    : [];

  const boardProjects = useMemo(
    () =>
      (activeBoard?.projectIds ?? [])
        .map((projectId) => projectsById[projectId])
        .filter((project): project is Project => Boolean(project)),
    [activeBoard?.projectIds, projectsById],
  );

  const statusCounts = useMemo(() => {
    return boardTasks.reduce<Record<string, number>>((accumulator, task) => {
      accumulator[task.status] = (accumulator[task.status] ?? 0) + 1;
      return accumulator;
    }, {});
  }, [boardTasks]);

  const hasActiveFilters =
    filters.projectId !== "all" ||
    filters.status !== "all" ||
    filters.platform !== "all" ||
    filters.search.trim().length > 0;
  const activeFilterCount = [
    filters.projectId !== "all",
    filters.status !== "all",
    filters.platform !== "all",
    filters.search.trim().length > 0,
  ].filter(Boolean).length;

  const handleCreateTask = (position?: FlowPosition) => {
    if (!isFocusMode) {
      setRightPanelCollapsed(false);
    }
    createTask(position);
  };

  const handleOpenTaskEditor = (taskId: string) => {
    if (selectedTaskId === taskId && !rightPanelCollapsed) {
      setRightPanelCollapsed(true);
      return;
    }

    setRightPanelCollapsed(false);
  };

  const handleEnterFocusMode = () => {
    if (isFocusMode) {
      return;
    }

    setFocusSnapshot({
      left: leftPanelCollapsed,
      top: topPanelCollapsed,
      right: rightPanelCollapsed,
    });
    setLeftPanelCollapsed(true);
    setTopPanelCollapsed(true);
    setRightPanelCollapsed(true);
    setIsFocusMode(true);
  };

  const handleExitFocusMode = () => {
    setIsFocusMode(false);

    if (focusSnapshot) {
      setLeftPanelCollapsed(focusSnapshot.left);
      setTopPanelCollapsed(focusSnapshot.top);
      setRightPanelCollapsed(focusSnapshot.right);
      setFocusSnapshot(null);
      return;
    }

    setLeftPanelCollapsed(false);
    setTopPanelCollapsed(false);
    setRightPanelCollapsed(false);
  };

  const handleToggleFocusMode = () => {
    if (isFocusMode) {
      handleExitFocusMode();
      return;
    }

    handleEnterFocusMode();
  };

  const handleDeleteTask = (taskId: string) => {
    const task = tasksById[taskId];

    if (!task) {
      return;
    }

    const shouldDelete = window.confirm(`确认删除任务“${task.title}”吗？相关子任务和关系也会一起移除。`);

    if (!shouldDelete) {
      return;
    }

    deleteTask(taskId);
  };

  if (!activeBoard) {
    return null;
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.12),_transparent_30%),linear-gradient(180deg,_#f8fbff_0%,_#eef4ff_100%)] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1800px] flex-col gap-4 p-4 xl:h-[calc(100vh-2rem)] xl:flex-row">
        {!leftPanelCollapsed ? (
          <div className="shrink-0 xl:min-h-0 xl:w-[280px]">
            <aside className="space-y-4 rounded-3xl border border-slate-200 bg-white/85 p-4 shadow-sm shadow-slate-200/80 xl:h-full xl:overflow-y-auto">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-[0.24em] text-sky-600">
                    AI Workflow OS
                  </p>
                  <div>
                    <h1 className="text-2xl font-semibold text-slate-900">任务流管理系统</h1>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      先用管理视图把任务、关系、项目归属和子任务执行密度看清楚。
                    </p>
                  </div>
                </div>
                <IconButton
                  label="收起左侧"
                  onClick={() => setLeftPanelCollapsed(true)}
                >
                  <ChevronLeftIcon className="h-4 w-4" />
                </IconButton>
              </div>

              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white/80 p-3">
                <div>
                  <p className="text-[13px] font-semibold text-slate-900">任务流画布</p>
                  <p className="text-[11px] leading-5 text-slate-500">
                    切换你当前要介入的流程。
                  </p>
                </div>
                <div className="space-y-2">
                  {workspace.boards.map((board) => (
                    <button
                      key={board.id}
                      type="button"
                      onClick={() => setBoard(board.id)}
                      className={clsx(
                        "w-full rounded-2xl border px-3 py-3 text-left transition-colors",
                        board.id === activeBoard.id
                          ? "border-sky-200 bg-sky-50"
                          : "border-slate-200 bg-white hover:border-slate-300",
                      )}
                    >
                      <p className="text-sm font-medium text-slate-900">{board.name}</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{board.summary}</p>
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-3 rounded-2xl border border-slate-200 bg-white/80 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-slate-900">筛选器</p>
                    <p className="text-[11px] leading-5 text-slate-500">
                      按项目、状态、平台快速收敛画布。
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearFilters}
                    disabled={!hasActiveFilters}
                    className="rounded-full border border-slate-300 px-2.5 py-1 text-[11px] text-slate-600 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    清空
                  </button>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-500">搜索</span>
                  <input
                    value={filters.search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="任务标题 / 标签"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-normal text-slate-900 outline-none ring-0 placeholder:text-[11px] placeholder:font-normal placeholder:text-slate-400 focus:border-sky-500"
                  />
                </label>

                <FilterSelect
                  label="项目"
                  value={filters.projectId}
                  onChange={setProjectFilter}
                  options={[
                    { value: "all", label: "全部项目" },
                    ...boardProjects.map((project) => ({
                      value: project.id,
                      label: `${project.code} · ${project.name}`,
                    })),
                  ]}
                />

                <FilterSelect
                  label="状态"
                  value={filters.status}
                  onChange={setStatusFilter}
                  options={[
                    { value: "all", label: "全部状态" },
                    ...TASK_STATUSES.map((status) => ({
                      value: status,
                      label: TASK_STATUS_LABELS[status],
                    })),
                  ]}
                />

                <FilterSelect
                  label="平台"
                  value={filters.platform}
                  onChange={setPlatformFilter}
                  options={[
                    { value: "all", label: "全部平台" },
                    ...PROJECT_PLATFORMS.map((platform) => ({
                      value: platform,
                      label: PROJECT_PLATFORM_LABELS[platform],
                    })),
                  ]}
                />
              </section>
            </aside>
          </div>
        ) : null}

        <section className="relative flex min-h-[62vh] min-w-0 flex-1 flex-col gap-4 xl:min-h-0">
          {leftPanelCollapsed ? (
            <EdgeExpandHandle
              side="left"
              label={
                hasActiveFilters
                  ? `展开左侧筛选器，当前已启用 ${activeFilterCount} 项筛选`
                  : "展开左侧筛选器"
              }
              onClick={() => setLeftPanelCollapsed(false)}
            >
              <ChevronRightIcon className="h-4 w-4" />
            </EdgeExpandHandle>
          ) : null}

          {topPanelCollapsed ? (
            <EdgeExpandHandle
              side="top"
              label="展开顶部概览"
              onClick={() => setTopPanelCollapsed(false)}
            >
              <ChevronDownIcon className="h-4 w-4" />
            </EdgeExpandHandle>
          ) : null}

          {rightPanelCollapsed ? (
            <EdgeExpandHandle
              side="right"
              label="展开右侧详情"
              onClick={() => setRightPanelCollapsed(false)}
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </EdgeExpandHandle>
          ) : null}

          {!topPanelCollapsed ? (
            <div className="rounded-3xl border border-slate-200 bg-white/85 p-4 shadow-sm shadow-slate-200/70">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700">
                      当前画布
                    </span>
                    <span className="text-xs text-slate-500">
                      可拖拽节点位置，便于后续沉淀成长期任务地图
                    </span>
                  </div>

                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-2xl font-semibold text-slate-900">{activeBoard.name}</h2>
                      <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
                        {activeBoard.summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <IconButton
                        label={isFocusMode ? "退出专注模式" : "进入专注模式"}
                        onClick={handleToggleFocusMode}
                      >
                        <FocusModeActionIcon className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label="收起顶部"
                        onClick={() => setTopPanelCollapsed(true)}
                      >
                        <ChevronUpIcon className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 xl:justify-end">
                  <StatCard label="总任务" value={String(boardTasks.length)} />
                  <StatCard label="进行中" value={String(statusCounts.inProgress ?? 0)} />
                  <StatCard label="阻塞" value={String(statusCounts.blocked ?? 0)} />
                  <StatCard label="已完成" value={String(statusCounts.done ?? 0)} />
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                当前显示
                {" "}
                <span className="font-semibold text-slate-900">{filteredTasks.length}</span>
                {" "}
                /
                {" "}
                <span className="font-semibold text-slate-900">{boardTasks.length}</span>
                {" "}
                个任务
              </div>
            </div>
          ) : null}

          <div className="flex-1 min-h-[520px] xl:min-h-0">
            <TaskCanvas
              board={activeBoard}
              tasks={filteredTasks}
              relations={boardRelations}
              projectsById={projectsById}
              subtasksByTaskId={subtasksByTaskId}
              selectedTaskId={selectedTaskId}
              isFocusMode={isFocusMode}
              onTaskSelect={selectTask}
              onTaskCreate={handleCreateTask}
              onTaskEdit={handleOpenTaskEditor}
              onTaskDelete={handleDeleteTask}
              onTaskMove={updateTaskPosition}
              onToggleFocusMode={handleToggleFocusMode}
            />
          </div>
        </section>

        {!rightPanelCollapsed ? (
          <div className="shrink-0 xl:min-h-0 xl:w-[380px]">
            <div className="flex h-full min-h-[480px] flex-col gap-3 xl:min-h-0">
              <div className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white/85 p-3 shadow-sm shadow-slate-200/70">
                <div>
                  <p className="text-sm font-semibold text-slate-900">任务详情</p>
                  <p className="text-xs text-slate-500">
                    {selectedTask ? "查看子任务、关联项目和上下游关系" : "先从画布中选择一个任务"}
                  </p>
                </div>
                <IconButton
                  label="收起右侧"
                  onClick={() => setRightPanelCollapsed(true)}
                >
                  <ChevronRightIcon className="h-4 w-4" />
                </IconButton>
              </div>

              <div className="min-h-[420px] flex-1 xl:min-h-0">
                <TaskDetailPanel
                  task={selectedTask}
                  project={selectedProject}
                  projects={boardProjects}
                  subtasks={selectedSubtasks}
                  relatedTasks={selectedRelatedTasks}
                  onTaskUpdate={updateTask}
                  onTaskDelete={handleDeleteTask}
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}

type PanelCollapseSnapshot = {
  left: boolean;
  top: boolean;
  right: boolean;
};

type FilterOption<T extends string> = {
  value: T;
  label: string;
};

type FilterSelectProps<T extends string> = {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: FilterOption<T>[];
};

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: FilterSelectProps<T>) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-medium text-slate-500">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-normal leading-tight text-slate-900 outline-none focus:border-sky-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

type StatCardProps = {
  label: string;
  value: string;
};

function StatCard({ label, value }: StatCardProps) {
  return (
    <div className="flex h-[112px] w-[108px] flex-col justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
      <p className="break-keep whitespace-nowrap text-sm font-medium text-slate-500">{label}</p>
      <p className="text-3xl font-semibold leading-none text-slate-900">{value}</p>
    </div>
  );
}

type IconButtonProps = {
  label: string;
  onClick: () => void;
  children: ReactNode;
};

function IconButton({ label, onClick, children }: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
    >
      {children}
    </button>
  );
}

type EdgeExpandHandleProps = {
  side: "left" | "right" | "top";
  label: string;
  onClick: () => void;
  children: ReactNode;
};

function EdgeExpandHandle({
  side,
  label,
  onClick,
  children,
}: EdgeExpandHandleProps) {
  const wrapperClassName =
    side === "left"
      ? "absolute inset-y-0 left-0 z-20 w-10"
      : side === "right"
        ? "absolute inset-y-0 right-0 z-20 w-10"
        : "absolute left-1/2 top-0 z-20 h-10 w-24 -translate-x-1/2";

  const buttonClassName =
    side === "left"
      ? "left-0 top-1/2 -translate-y-1/2 -translate-x-2 group-hover:translate-x-0 group-focus-within:translate-x-0"
      : side === "right"
        ? "right-0 top-1/2 -translate-y-1/2 translate-x-2 group-hover:translate-x-0 group-focus-within:translate-x-0"
        : "left-1/2 top-0 -translate-x-1/2 -translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0";

  return (
    <div className={clsx("group", wrapperClassName)}>
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        title={label}
        className={clsx(
          "absolute inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white/95 text-slate-600 shadow-sm shadow-slate-200/80 opacity-0 transition duration-150 hover:border-slate-400 hover:text-slate-900 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200 group-hover:opacity-100 group-focus-within:opacity-100",
          buttonClassName,
        )}
      >
        {children}
      </button>
    </div>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M11.5 4.5 6 10l5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8.5 4.5 14 10l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronUpIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4.5 11.5 10 6l5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4.5 8.5 10 14l5.5-5.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FocusModeActionIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="5.25" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="10" cy="10" r="1.4" fill="currentColor" />
      <path
        d="M10 1.75v2.1M10 16.15v2.1M1.75 10h2.1M16.15 10h2.1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

