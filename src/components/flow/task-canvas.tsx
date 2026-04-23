"use client";

import {
  Background,
  ControlButton,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type ReactFlowInstance,
  type Edge,
} from "@xyflow/react";
import { useCallback, useMemo, useRef, useState, type MouseEvent } from "react";

import {
  TaskNode,
  type TaskFlowNode,
} from "@/components/flow/task-node";
import { countCompletedSubtasks } from "@/lib/domain/task-flow-view";
import {
  TASK_RELATION_LABELS,
  type FlowBoard,
  type FlowPosition,
  type Project,
  type Subtask,
  type Task,
  type TaskRelation,
} from "@/lib/domain/task-flow";

const nodeTypes = {
  task: TaskNode,
};

const CANVAS_ARIA_LABEL_CONFIG = {
  "controls.ariaLabel": "画布控件",
  "controls.zoomIn.ariaLabel": "放大",
  "controls.zoomOut.ariaLabel": "缩小",
  "controls.fitView.ariaLabel": "聚焦",
  "controls.interactive.ariaLabel": "锁定",
  "minimap.ariaLabel": "缩略图",
} as const;

type TaskCanvasProps = {
  board: FlowBoard;
  tasks: Task[];
  relations: TaskRelation[];
  projectsById: Record<string, Project>;
  subtasksByTaskId: Record<string, Subtask[]>;
  selectedTaskId: string | null;
  isFocusMode: boolean;
  onTaskSelect: (taskId: string) => void;
  onTaskCreate: (position?: FlowPosition) => void;
  onTaskEdit: (taskId: string) => void;
  onTaskDelete: (taskId: string) => void;
  onTaskMove: (taskId: string, position: FlowPosition) => void;
  onToggleFocusMode: () => void;
};

export function TaskCanvas({
  board,
  tasks,
  relations,
  projectsById,
  subtasksByTaskId,
  selectedTaskId,
  isFocusMode,
  onTaskSelect,
  onTaskCreate,
  onTaskEdit,
  onTaskDelete,
  onTaskMove,
  onToggleFocusMode,
}: TaskCanvasProps) {
  const filteredTaskIds = useMemo(() => new Set(tasks.map((task) => task.id)), [tasks]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);

  const builtNodes = useMemo<TaskFlowNode[]>(() => {
    return tasks.flatMap((task) => {
      const project = projectsById[task.projectId];

      if (!project) {
        return [];
      }

      const subtasks = subtasksByTaskId[task.id] ?? [];

      return [
        {
          id: task.id,
          type: "task",
          position: board.layout[task.id] ?? { x: 0, y: 0 },
          data: {
            task,
            project,
            completedSubtasks: countCompletedSubtasks(subtasks),
            totalSubtasks: subtasks.length,
            isSelected: selectedTaskId === task.id,
            onSelect: onTaskSelect,
          },
        },
      ];
    });
  }, [board.layout, onTaskSelect, projectsById, selectedTaskId, subtasksByTaskId, tasks]);

  const edges = useMemo<Edge[]>(() => {
    return relations
      .filter(
        (relation) =>
          filteredTaskIds.has(relation.sourceTaskId) &&
          filteredTaskIds.has(relation.targetTaskId),
      )
      .map((relation) => ({
        id: relation.id,
        source: relation.sourceTaskId,
        target: relation.targetTaskId,
        label: TASK_RELATION_LABELS[relation.type],
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 18,
          height: 18,
        },
        animated: relation.type === "parallel",
        style: {
          strokeWidth: relation.type === "blocks" ? 2.5 : 1.8,
          stroke:
            relation.type === "blocks"
              ? "#fb7185"
              : relation.type === "parallel"
                ? "#a78bfa"
                : "#38bdf8",
          strokeDasharray: relation.type === "parallel" ? "6 4" : undefined,
        },
        labelStyle: {
          fill:
            relation.type === "blocks"
              ? "#be123c"
              : relation.type === "parallel"
                ? "#6d28d9"
                : "#0369a1",
          fontSize: 11,
          fontWeight: 600,
        },
        labelBgPadding: [6, 4],
        labelBgBorderRadius: 8,
        labelBgStyle: {
          fill: "#ffffff",
          opacity: 0.94,
        },
      }));
  }, [filteredTaskIds, relations]);

  const handleNodeDrag = useCallback(
    (_event: MouseEvent, node: TaskFlowNode) => {
      onTaskMove(node.id, node.position);
    },
    [onTaskMove],
  );

  const getViewportCenterPosition = useCallback((): FlowPosition | undefined => {
    if (!reactFlowInstance || !containerRef.current) {
      return undefined;
    }

    const bounds = containerRef.current.getBoundingClientRect();

    return reactFlowInstance.screenToFlowPosition({
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
    });
  }, [reactFlowInstance]);

  const handleAddTask = useCallback(() => {
    onTaskCreate(getViewportCenterPosition());
  }, [getViewportCenterPosition, onTaskCreate]);

  const handlePaneDoubleClick = useCallback(
    (event: MouseEvent) => {
      if (!reactFlowInstance) {
        onTaskCreate();
        return;
      }

      onTaskCreate(
        reactFlowInstance.screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        }),
      );
    },
    [onTaskCreate, reactFlowInstance],
  );

  if (tasks.length === 0) {
    return (
      <div
        ref={containerRef}
        className="flex h-full min-h-[520px] items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 text-center xl:min-h-0"
      >
        <div className="space-y-2">
          <p className="text-base font-semibold text-slate-700">当前筛选下没有匹配任务</p>
          <p className="text-sm text-slate-500">
            可以清空筛选条件，或者切换到其它任务流画布继续查看。
          </p>
          <button
            type="button"
            onClick={handleAddTask}
            className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
          >
            新建任务
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full min-h-[520px] overflow-hidden rounded-3xl border border-slate-200 bg-white/85 shadow-sm shadow-slate-200/70 xl:min-h-0"
    >
      <ReactFlow
        nodes={builtNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        ariaLabelConfig={CANVAS_ARIA_LABEL_CONFIG}
        onInit={setReactFlowInstance}
        onNodeClick={(_, node) => onTaskSelect(node.id)}
        onNodeDoubleClick={(_, node) => {
          onTaskSelect(node.id);
          onTaskEdit(node.id);
        }}
        onPaneDoubleClick={handlePaneDoubleClick}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={(_, node) => onTaskMove(node.id, node.position)}
        fitView
        defaultViewport={board.viewport}
        proOptions={{ hideAttribution: true }}
        minZoom={0.35}
        maxZoom={1.4}
      >
        <MiniMap
          pannable
          zoomable
          nodeColor={(node) => (node.id === selectedTaskId ? "#0ea5e9" : "#94a3b8")}
          maskColor="rgba(226, 232, 240, 0.7)"
          className="!rounded-2xl !border !border-slate-200 !bg-white/95"
        />
        <Controls className="!border !border-slate-200 !bg-white/95 !text-slate-700">
          <ControlButton
            onClick={handleAddTask}
            title="新增"
            aria-label="新增"
          >
            <AddTaskIcon className="h-4 w-4" />
          </ControlButton>
          <ControlButton
            onClick={() => {
              if (selectedTaskId) {
                onTaskEdit(selectedTaskId);
              }
            }}
            title="编辑"
            aria-label="编辑"
            disabled={!selectedTaskId}
          >
            <EditTaskIcon className="h-4 w-4" />
          </ControlButton>
          <ControlButton
            onClick={() => {
              if (selectedTaskId) {
                onTaskDelete(selectedTaskId);
              }
            }}
            title="删除"
            aria-label="删除"
            disabled={!selectedTaskId}
          >
            <DeleteTaskIcon className="h-4 w-4" />
          </ControlButton>
          <ControlButton
            onClick={onToggleFocusMode}
            title={isFocusMode ? "退出专注模式" : "进入专注模式"}
            aria-label={isFocusMode ? "退出专注模式" : "进入专注模式"}
          >
            {isFocusMode ? (
              <ExitFocusModeIcon className="h-4 w-4" />
            ) : (
              <FocusModeIcon className="h-4 w-4" />
            )}
          </ControlButton>
        </Controls>
        <Background color="#cbd5e1" gap={24} size={1.1} />
      </ReactFlow>
    </div>
  );
}

function AddTaskIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M10 6.25v7.5M6.25 10h7.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EditTaskIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="m6.5 13.5 7-7 1.75 1.75-7 7L5.5 16l.75-2.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.75 7.25 14.5 9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DeleteTaskIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.75 6.25h8.5M7.25 6.25V5a.75.75 0 0 1 .75-.75h4a.75.75 0 0 1 .75.75v1.25M7.75 8.75v5.5M10 8.75v5.5M12.25 8.75v5.5M6.5 6.25l.5 9a1 1 0 0 0 1 .95h4a1 1 0 0 0 1-.95l.5-9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FocusModeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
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

function ExitFocusModeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="5.25" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="10" cy="10" r="1.4" fill="currentColor" />
      <path
        d="M5 15 15 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
