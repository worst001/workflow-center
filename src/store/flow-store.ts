"use client";

import { create } from "zustand";

import { sampleWorkspace } from "@/lib/data/sample-workspace";
import type {
  FlowFilters,
  FlowBoard,
  FlowPosition,
  Task,
  TaskPriority,
  TaskStatus,
  WorkspaceData,
} from "@/lib/domain/task-flow";

export const DEFAULT_FLOW_FILTERS: FlowFilters = {
  projectId: "all",
  status: "all",
  platform: "all",
  search: "",
};

type FlowStore = {
  workspace: WorkspaceData;
  selectedBoardId: string;
  selectedTaskId: string | null;
  filters: FlowFilters;
  setBoard: (boardId: string) => void;
  selectTask: (taskId: string | null) => void;
  setProjectFilter: (projectId: FlowFilters["projectId"]) => void;
  setStatusFilter: (status: FlowFilters["status"]) => void;
  setPlatformFilter: (platform: FlowFilters["platform"]) => void;
  setSearch: (search: string) => void;
  clearFilters: () => void;
  createTask: (position?: FlowPosition) => void;
  updateTask: (taskId: string, patch: TaskUpdatePatch) => void;
  deleteTask: (taskId: string) => void;
  updateTaskPosition: (taskId: string, position: FlowPosition) => void;
};

export type TaskUpdatePatch = Partial<
  Pick<
    Task,
    | "projectId"
    | "title"
    | "summary"
    | "status"
    | "priority"
    | "progress"
    | "owner"
    | "tags"
    | "validatorRefs"
    | "artifactRefs"
  >
>;

function getBoardTasks(workspace: WorkspaceData, boardId: string): Task[] {
  return workspace.tasks.filter((task) => task.boardId === boardId);
}

function getInitialTaskId(workspace: WorkspaceData, boardId: string): string | null {
  const boardTasks = getBoardTasks(workspace, boardId);
  const preferredTask =
    boardTasks.find((task) => task.status === "inProgress") ??
    boardTasks.find((task) => task.status === "blocked") ??
    boardTasks[0];

  return preferredTask?.id ?? null;
}

function clampProgress(progress: number): number {
  return Math.max(0, Math.min(100, progress));
}

function normalizeStringArray(values: string[] | undefined): string[] | undefined {
  if (!values) {
    return values;
  }

  return values
    .map((value) => value.trim())
    .filter(Boolean);
}

function normalizeTaskPatch(patch: TaskUpdatePatch): TaskUpdatePatch {
  return {
    ...patch,
    title:
      patch.title === undefined
        ? undefined
        : patch.title.trim() || "未命名任务",
    summary:
      patch.summary === undefined
        ? undefined
        : patch.summary.trim() || "补充任务说明，明确输入、输出和完成条件。",
    owner:
      patch.owner === undefined
        ? undefined
        : patch.owner.trim() || undefined,
    progress:
      patch.progress === undefined
        ? undefined
        : clampProgress(patch.progress),
    tags: normalizeStringArray(patch.tags),
    validatorRefs: normalizeStringArray(patch.validatorRefs),
    artifactRefs: normalizeStringArray(patch.artifactRefs),
  };
}

function getBoardProjectIds(tasks: Task[], boardId: string): string[] {
  return Array.from(
    new Set(
      tasks
        .filter((task) => task.boardId === boardId)
        .map((task) => task.projectId),
    ),
  );
}

function getBoardById(workspace: WorkspaceData, boardId: string): FlowBoard | undefined {
  return workspace.boards.find((board) => board.id === boardId);
}

function getDefaultTaskPosition(workspace: WorkspaceData, boardId: string): FlowPosition {
  const board = getBoardById(workspace, boardId);

  if (!board) {
    return { x: 140, y: 140 };
  }

  const boardPositions = Object.values(board.layout);

  if (boardPositions.length === 0) {
    return { x: 140, y: 140 };
  }

  const rightMostPosition = boardPositions.reduce((current, position) =>
    position.x > current.x ? position : current,
  );

  return {
    x: rightMostPosition.x + 320,
    y: rightMostPosition.y,
  };
}

function getDefaultProjectId(
  workspace: WorkspaceData,
  boardId: string,
  filters: FlowFilters,
): string {
  const board = getBoardById(workspace, boardId);
  const boardProjectIds = board?.projectIds ?? [];

  if (filters.projectId !== "all" && boardProjectIds.includes(filters.projectId)) {
    return filters.projectId;
  }

  if (filters.platform !== "all") {
    const platformProject =
      workspace.projects.find(
        (project) =>
          boardProjectIds.includes(project.id) && project.platform === filters.platform,
      ) ??
      workspace.projects.find((project) => project.platform === filters.platform);

    if (platformProject) {
      return platformProject.id;
    }
  }

  return boardProjectIds[0] ?? workspace.projects[0]?.id ?? "";
}

function getDefaultTaskStatus(filters: FlowFilters): TaskStatus {
  return filters.status === "all" ? "draft" : filters.status;
}

function createTaskId(): string {
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const initialBoardId = sampleWorkspace.boards[0]?.id ?? "";

export const useFlowStore = create<FlowStore>((set) => ({
  workspace: sampleWorkspace,
  selectedBoardId: initialBoardId,
  selectedTaskId: getInitialTaskId(sampleWorkspace, initialBoardId),
  filters: DEFAULT_FLOW_FILTERS,
  setBoard: (boardId) =>
    set((state) => ({
      selectedBoardId: boardId,
      selectedTaskId: getInitialTaskId(state.workspace, boardId),
    })),
  selectTask: (taskId) => set({ selectedTaskId: taskId }),
  setProjectFilter: (projectId) =>
    set((state) => ({
      filters: { ...state.filters, projectId },
    })),
  setStatusFilter: (status) =>
    set((state) => ({
      filters: { ...state.filters, status },
    })),
  setPlatformFilter: (platform) =>
    set((state) => ({
      filters: { ...state.filters, platform },
    })),
  setSearch: (search) =>
    set((state) => ({
      filters: { ...state.filters, search },
    })),
  clearFilters: () => set({ filters: DEFAULT_FLOW_FILTERS }),
  createTask: (position) =>
    set((state) => {
      const board = getBoardById(state.workspace, state.selectedBoardId);

      if (!board) {
        return state;
      }

      const taskId = createTaskId();
      const projectId = getDefaultProjectId(
        state.workspace,
        state.selectedBoardId,
        state.filters,
      );
      const nextTask: Task = {
        id: taskId,
        boardId: state.selectedBoardId,
        projectId,
        title: "新任务",
        summary: "补充任务说明，明确输入、输出和完成条件。",
        status: getDefaultTaskStatus(state.filters),
        priority: "medium" satisfies TaskPriority,
        progress: 0,
        owner: undefined,
        subtaskIds: [],
        validatorRefs: [],
        artifactRefs: [],
        tags: [],
      };
      const nextTasks = [...state.workspace.tasks, nextTask];
      const nextBoards = state.workspace.boards.map((item) =>
        item.id !== state.selectedBoardId
          ? item
          : {
              ...item,
              taskIds: [...item.taskIds, taskId],
              projectIds: getBoardProjectIds(nextTasks, item.id),
              layout: {
                ...item.layout,
                [taskId]:
                  position ?? getDefaultTaskPosition(state.workspace, state.selectedBoardId),
              },
            },
      );

      return {
        workspace: {
          ...state.workspace,
          tasks: nextTasks,
          boards: nextBoards,
        },
        selectedTaskId: taskId,
      };
    }),
  updateTask: (taskId, patch) =>
    set((state) => {
      const currentTask = state.workspace.tasks.find((task) => task.id === taskId);

      if (!currentTask) {
        return state;
      }

      const nextTasks = state.workspace.tasks.map((task) =>
        task.id !== taskId
          ? task
          : {
              ...task,
              ...normalizeTaskPatch(patch),
            },
      );

      return {
        workspace: {
          ...state.workspace,
          tasks: nextTasks,
          boards: state.workspace.boards.map((board) =>
            board.id !== currentTask.boardId
              ? board
              : {
                  ...board,
                  projectIds: getBoardProjectIds(nextTasks, board.id),
                },
          ),
        },
      };
    }),
  deleteTask: (taskId) =>
    set((state) => {
      const currentTask = state.workspace.tasks.find((task) => task.id === taskId);

      if (!currentTask) {
        return state;
      }

      const nextTasks = state.workspace.tasks.filter((task) => task.id !== taskId);
      const nextSubtasks = state.workspace.subtasks.filter(
        (subtask) => subtask.taskId !== taskId,
      );
      const nextRelations = state.workspace.relations.filter(
        (relation) =>
          relation.sourceTaskId !== taskId && relation.targetTaskId !== taskId,
      );
      const nextBoards = state.workspace.boards.map((board) => {
        if (board.id !== currentTask.boardId) {
          return board;
        }

        const nextLayout = { ...board.layout };
        delete nextLayout[taskId];

        return {
          ...board,
          taskIds: board.taskIds.filter((id) => id !== taskId),
          projectIds: getBoardProjectIds(nextTasks, board.id),
          layout: nextLayout,
        };
      });

      const nextWorkspace: WorkspaceData = {
        ...state.workspace,
        tasks: nextTasks,
        subtasks: nextSubtasks,
        relations: nextRelations,
        boards: nextBoards,
      };

      return {
        workspace: nextWorkspace,
        selectedTaskId:
          state.selectedTaskId === taskId
            ? getInitialTaskId(nextWorkspace, state.selectedBoardId)
            : state.selectedTaskId,
      };
    }),
  updateTaskPosition: (taskId, position) =>
    set((state) => ({
      workspace: {
        ...state.workspace,
        boards: state.workspace.boards.map((board) =>
          board.id !== state.selectedBoardId
            ? board
            : {
                ...board,
                layout: {
                  ...board.layout,
                  [taskId]: position,
                },
              },
        ),
      },
    })),
}));
